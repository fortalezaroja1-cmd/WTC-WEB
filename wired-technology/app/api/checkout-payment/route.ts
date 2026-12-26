import {enabled,isMP,prepare} from "@/lib/mp-checkout";
import { depositPaid, depositOpen, depositReview, OFFICE_DEPOSIT, onlineAllowed } from "@/lib/checkout-terms";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { createIionCollect } from "@/lib/iion";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const orderId = req.nextUrl.searchParams.get("orderId") || "";
  const requestId = req.nextUrl.searchParams.get("requestId") || "";
  if (requestId.length < 20 || requestId.length > 100) return NextResponse.json({ error: "Solicitud inválida" }, { status: 400 });
  const order = await prisma.order.findUnique({ where: { id: orderId }, select: { paymentProvider:true, shipStatus:true, notes: true, paymentStatus: true, total: true, shipping: true } });
  const metaText = order?.notes?.match(/\[WT_META\]([\s\S]*?)\[\/WT_META\]/)?.[1];
  let meta: { deliveryPending?:boolean; deliveryCity?:string; rewardDiscount?:number; rewardRate?:number; rewardTarget?:string; giftName?:string; catalogSavings?:number; requestId?: string; paymentChoice?: string; deposit?: number; fee?: number; shippingQuoted?: boolean; stockValidated?: boolean } = {};
  try { meta = JSON.parse(metaText || "{}"); } catch {}
  if (!order || !metaText || meta.requestId !== requestId) return NextResponse.json({ error: "Pedido no encontrado" }, { status: 404 });
  const waiting=order.paymentProvider==="MP_WAIT",review=[depositReview,"MP_REVIEW"].includes(order.paymentProvider||""),received=[depositPaid,"MP_DEPOSIT_PAID"].includes(order.paymentProvider||"");
  return NextResponse.json({ waiting,gateway:isMP(order.paymentProvider)||(!order.paymentProvider&&enabled)?"Mercado Pago":"Iion Pay",paymentStatus: order.paymentStatus, cancelled:order.shipStatus==="CANCELLED", deliveryPending:!!meta.deliveryPending, deliveryCity:meta.deliveryCity,
    priceInfo:meta.catalogSavings===undefined?undefined:{catalog:meta.catalogSavings,discount:meta.rewardDiscount,rate:meta.rewardRate,target:meta.rewardTarget,gift:meta.giftName},
    depositPaid:received,review,
    fee:meta.fee, deposit:meta.deposit, shippingQuoted:meta.shippingQuoted,
    paymentReady: onlineAllowed(meta) && order.shipStatus !== "CANCELLED" && order.paymentStatus === "PENDING" && !waiting&&!received&&!review,
    shipping: meta.shippingQuoted ? Number(order.shipping) : null,
    total: Number(order.total) });
}

export async function POST(req: NextRequest) {
  try {
    const { orderId, requestId, expectedTotal:bodyTotal } = await req.json();
    if (typeof orderId !== "string" || typeof requestId !== "string" || requestId.length < 20 || requestId.length > 100) {
      return NextResponse.json({ error: "Solicitud inválida" }, { status: 400 });
    }
    const order = await prisma.order.findUnique({ where: { id: orderId }, include: { customer: true } });
    const metaText = order?.notes?.match(/\[WT_META\]([\s\S]*?)\[\/WT_META\]/)?.[1];
    let meta: { deliveryPending?:boolean; deliveryCity?:string; rewardDiscount?:number; rewardRate?:number; rewardTarget?:string; giftName?:string; catalogSavings?:number; requestId?: string; paymentChoice?: string; deposit?: number; fee?: number; shippingQuoted?: boolean; stockValidated?: boolean; payerEmail?: string | null; payerDocumentType?: "CC" | "CE" | "NIT" | "PP"; payerDocumentNumber?: string } = {};
    try { meta = JSON.parse(metaText || "{}"); } catch {}
    if (!order || meta.requestId !== requestId || !metaText) return NextResponse.json({ error: "Pedido no encontrado" }, { status: 404 });
    if (order.paymentStatus === "APPROVED") return NextResponse.json({ error: "Este pedido ya está pagado" }, { status: 409 });
    const office = meta.deposit === OFFICE_DEPOSIT;
    if (order.shipStatus === "CANCELLED" || order.paymentStatus !== "PENDING" || order.paymentProvider === depositPaid || order.paymentProvider === depositReview) return NextResponse.json({error:"Consulta el estado del pedido antes de pagar."},{status:409});
    if (!onlineAllowed(meta)) return NextResponse.json({ error: "Estamos confirmando inventario y costo final de entrega. Te avisaremos cuando puedas pagar." }, { status: 409 });
    if (!office && typeof bodyTotal==="number" && bodyTotal!==Number(order.total))return NextResponse.json({error:"El total cambió. Actualiza el pedido antes de pagar."},{status:409});
    if (order.iionCollectUrl && order.iionExpiresAt && order.iionExpiresAt > new Date()) {
      return NextResponse.json({ collectUrl: order.iionCollectUrl, amount: office ? OFFICE_DEPOSIT : Number(order.total) });
    }
    if (office && order.iionPaymentId) return NextResponse.json({error:"Hay un anticipo anterior. Contacta a Wired para revisarlo antes de volver a pagar."},{status:409});
    const amount = office ? OFFICE_DEPOSIT : Math.round(Number(order.total));
    if (!Number.isFinite(amount) || amount < 5000) return NextResponse.json({ error: "El total debe ser de al menos $5.000" }, { status: 400 });
    if(isMP(order.paymentProvider)||(enabled&&!order.iionPaymentId)){
      if(!office&&bodyTotal!==amount)return NextResponse.json({error:"Actualiza el total del pedido."},{status:409});
      return await prepare(order,office);
    }
    const payment = await createIionCollect({
      reference: office ? `ANT-${order.number}` : order.number,
      idempotencyKey: office ? `deposit-${order.id}` : `catalog-${order.id}-${order.updatedAt.getTime()}`,
      feeMode: office ? "MERCHANT_PAYS" : undefined,
      amount, description: `${office ? "Anticipo" : "Pedido"} ${order.number} - Wired Technology${meta.rewardDiscount?" · Bono -$"+meta.rewardDiscount.toLocaleString("es-CO"):""}`,
      customerName: order.customer?.name, customerEmail: meta.payerEmail === undefined ? order.customer?.email : meta.payerEmail || undefined,
      customerDocType: meta.payerDocumentNumber ? meta.payerDocumentType : undefined,
      customerDocNumber: meta.payerDocumentNumber || undefined,
      metadata: { system: "catalog", orderId: order.id, orderNumber: order.number },
    });
    const saved = await prisma.order.updateMany({ where: { id: order.id, updatedAt:order.updatedAt, paymentStatus:"PENDING", ...(office ? {iionPaymentId:null} : {}) }, data: {
      paymentStatus: "PENDING", paymentProvider: office ? depositOpen : "IION", paymentMethod: office ? "Anticipo pendiente · saldo contraentrega" : "iion pay", iionPaymentId: payment.id,
      iionCollectUrl: payment.collectUrl, iionExpiresAt: new Date(payment.expiresAt),
    } });
    if (!saved.count) return NextResponse.json({error:"El pedido cambió. Actualiza para comprobar el pago."},{status:409});
    await prisma.orderHistory.create({data:{orderId:order.id,action:office?"Anticipo solicitado $25.000 · saldo contraentrega":"Enlace de pago iion pay generado por cliente",actor:"cliente"}});
    return NextResponse.json({ collectUrl: payment.collectUrl, amount });
  } catch (error) {
    const code = error instanceof Error ? error.message : "";
    return NextResponse.json({ error: code === "IION_NOT_CONFIGURED" ? "Iion Pay no está disponible. Tu pedido quedó registrado. Vuelve a intentar el pago más tarde." : "No pudimos preparar el pago. Inténtalo de nuevo." }, { status: 503 });
  }
}


export async function PATCH(req:NextRequest){
 const fail=(error:string,status=400)=>NextResponse.json({error},{status});
 try{
  const body=await req.json();
  const clean=(v:unknown,max:number)=>typeof v==="string"?v.replace(/[\[\]\r\n<>]/g," ").trim().slice(0,max):"";
  const {orderId,requestId}=body;
  if(typeof orderId!=="string"||typeof requestId!=="string"||!/^[A-Za-z0-9-]{20,100}$/.test(requestId))return fail("Solicitud inválida");
  const address=clean(body.address,180),barrio=clean(body.barrio,90),ref=clean(body.reference,140),name=clean(body.recipient,100),mobile=clean(body.mobile,22).replace(/\D/g,"").replace(/^57/,"");
  if(address.length<4||barrio.length<2||((name||mobile)&&(name.length<2||!/^3\d{9}$/.test(mobile))))return fail("Revisa la dirección y los datos de quien recibe.");
  if(/\b(vereda|vda|corregimiento|rural|finca|trocha|kil[oó]metro|km)\b/i.test(address+" "+barrio))return fail("Para una dirección rural contacta a Wired antes de despachar.");
  const order=await prisma.order.findUnique({where:{id:orderId}});
  const match=order?.notes?.match(/^\[WT_META\]([\s\S]*?)\[\/WT_META\]/);
  if(!order||!match)return fail("Pedido no encontrado",404);
  const meta=JSON.parse(match[1]);
  if(meta.requestId!==requestId||!meta.deliveryCity||meta.fulfillment!=="DELIVERY"||meta.paymentChoice!=="IION"||meta.office)return fail("Pedido no encontrado",404);
  if(order.paymentStatus!=="APPROVED"||!meta.deliveryPending||order.guide||["SHIPPED","DELIVERED","CANCELLED"].includes(order.shipStatus))return fail("Actualiza el pedido para confirmar su estado.",409);
  const destination=[meta.deliveryCity,address,barrio,ref,name&&"Recibe "+name,mobile].filter(Boolean).join(" · ");
  const visible=(order.notes||"").slice(match[0].length).split("\n").filter(l=>!l.includes("Dirección pendiente tras pago")).join("\n");
  const notes="[WT_META]"+JSON.stringify({...meta,deliveryPending:false,deliveryAddress:destination})+"[/WT_META]"+visible+"\nEntrega: "+destination;
  const saved=await prisma.order.updateMany({where:{id:order.id,updatedAt:order.updatedAt,paymentStatus:"APPROVED"},data:{notes}});
  return saved.count===1?NextResponse.json({ok:true}):fail("El pedido cambió. Actualiza la página.",409);
 }catch{return fail("No pudimos guardar la dirección. Inténtalo de nuevo.")}
}
