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
  let meta: { requestId?: string; paymentChoice?: string; deposit?: number; fee?: number; shippingQuoted?: boolean; stockValidated?: boolean } = {};
  try { meta = JSON.parse(metaText || "{}"); } catch {}
  if (!order || !metaText || meta.requestId !== requestId) return NextResponse.json({ error: "Pedido no encontrado" }, { status: 404 });
  return NextResponse.json({ paymentStatus: order.paymentStatus,
    depositPaid:order.paymentProvider === depositPaid, review: order.paymentProvider === depositReview,
    fee:meta.fee, deposit:meta.deposit, shippingQuoted:meta.shippingQuoted,
    paymentReady: onlineAllowed(meta) && order.shipStatus !== "CANCELLED" && order.paymentStatus === "PENDING" && order.paymentProvider !== depositPaid && order.paymentProvider !== depositReview,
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
    let meta: { requestId?: string; paymentChoice?: string; deposit?: number; fee?: number; shippingQuoted?: boolean; stockValidated?: boolean; payerEmail?: string | null; payerDocumentType?: "CC" | "CE" | "NIT" | "PP"; payerDocumentNumber?: string } = {};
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
    const payment = await createIionCollect({
      reference: office ? `ANT-${order.number}` : order.number,
      idempotencyKey: office ? `deposit-${order.id}` : `catalog-${order.id}-${order.updatedAt.getTime()}`,
      feeMode: office ? "MERCHANT_PAYS" : undefined,
      amount, description: `${office ? "Anticipo" : "Pedido"} ${order.number} - Wired Technology`,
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
