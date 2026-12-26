import {prisma} from "@/lib/db";
import {randomUUID,createHmac,timingSafeEqual} from "node:crypto";
import {NextResponse} from "next/server";
import type {Order} from "@prisma/client";
import {onlineAllowed,OFFICE_DEPOSIT} from "@/lib/checkout-terms";

const origin="https://catalogo.wtgy.online";
const api="https://api.mercadopago.com";
const token=process.env.MP_ACCESS_TOKEN?.trim();
const seller=process.env.MP_SELLER_ID?.trim();
const secret=process.env.MP_WEBHOOK_SECRET?.trim();
export const configured=!!(token&&seller&&/^\d+$/.test(seller)&&secret);
export const enabled=configured&&process.env.MP_ENABLED==="true"&&process.env.VERCEL_ENV==="production"&&!token?.startsWith("TEST-");
const headers=()=>({Authorization:"Bearer "+token,"Content-Type":"application/json"});
const fail=(error:string,status=409)=>NextResponse.json({error},{status});
type Attempt={nonce:string;url:string;amount:number;office:boolean;expires:number;preference:string};
export function isMP(provider:string|null){return !!provider?.startsWith("MP_")}
export async function prepare(order:Order,office:boolean){
 if(!enabled||order.iionPaymentId||order.iionCollectUrl||order.mpPaymentId||order.paymentStatus!=="PENDING"||order.shipStatus==="CANCELLED"||order.paymentProvider&&!["MP_OPEN","MP_DEPOSIT"].includes(order.paymentProvider))
   return fail("Hay un cobro anterior o en revisión. Confirma el estado con Wired antes de continuar.");
 const amount=office?OFFICE_DEPOSIT:Number(order.total);
 if(!Number.isSafeInteger(amount)||amount<5000)return fail("Revisa el importe del pedido.",400);
 const id="mp-pref:"+order.id;
 const previous=await prisma.paymentWebhookEvent.findUnique({where:{id}});
 if(previous){
  const old=previous.payload as unknown as Attempt;
  if(old.amount!==amount||old.office!==office||old.expires<=Date.now()+30000)return fail("El enlace venció o el total cambió. Contacta a Wired para revisar el pedido.");
  return NextResponse.json({collectUrl:old.url,amount});
 }
 const nonce=randomUUID(),expires=Date.now()+24*3600000;
 const back=origin+"/checkout?payment=";
 const response=await fetch(api+"/checkout/preferences",{method:"POST",headers:headers(),signal:AbortSignal.timeout(12000),body:JSON.stringify({
  items:[{id:order.number,title:(office?"Anticipo":"Pedido")+" Wired "+order.number,currency_id:"COP",unit_price:amount,quantity:1}],
  external_reference:order.id,metadata:{wired_attempt:nonce},expires:true,expiration_date_to:new Date(expires).toISOString(),
  back_urls:{success:back+"success",pending:back+"pending",failure:back+"failure"},auto_return:"approved",
  notification_url:origin+"/api/webhooks/mercadopago?source_news=webhooks"
 })});
 if(!response.ok)return fail("Mercado Pago no pudo abrir el cobro. Intenta más tarde.",503);
 const pref=await response.json();
 if(String(pref.collector_id)!==seller||!pref.id||!/^https:\/\/(www\.)?mercadopago\.com\.co\//.test(pref.init_point||""))return fail("Revisa la configuración de Mercado Pago.",503);
 const payload:Attempt={url:pref.init_point,amount,nonce,office,expires,preference:pref.id};
 const saved=await prisma.$transaction(async tx=>{
  const updated=await tx.order.updateMany({where:{id:order.id,updatedAt:order.updatedAt,paymentStatus:"PENDING",iionPaymentId:null,mpPaymentId:null},data:{paymentProvider:office?"MP_DEPOSIT":"MP_OPEN",paymentMethod:office?"Mercado Pago · anticipo pendiente":"Mercado Pago · pago pendiente"}});
  if(!updated.count)return false;
  await tx.paymentWebhookEvent.create({data:{id,event:"mp.preference",orderId:order.id,payload}});
  await tx.orderHistory.create({data:{orderId:order.id,actor:"checkout",action:"Mercado Pago · enlace generado por $"+amount}});
  return true;
 });
 return saved?NextResponse.json({collectUrl:payload.url,amount}):fail("El pedido cambió. Actualiza para verificar su estado.");
}

export function signed(id:string,h:Headers){
 const request=h.get("x-request-id");
 const fields=Object.fromEntries((h.get("x-signature")||"").split(",").map(v=>v.trim().split("=")));
 if(!secret||!request||!/^\d{1,23}$/.test(id)||!/^\d{10,13}$/.test(fields.ts)||!/^[a-f0-9]{64}$/i.test(fields.v1))return false;
 const digest=createHmac("sha256",secret).update("id:"+id+";request-id:"+request+";ts:"+fields.ts+";").digest();
 return timingSafeEqual(digest,Buffer.from(fields.v1,"hex"));
}

export async function receive(id:string){
 const res=await fetch(api+"/v1/payments/"+id,{headers:headers(),cache:"no-store",signal:AbortSignal.timeout(10000)});
 if(!res.ok)throw Error("payment lookup");
 const p=await res.json();
 if(!p.live_mode||String(p.id)!==id||String(p.collector_id)!==seller||typeof p.external_reference!=="string"||!p.metadata?.wired_attempt)return;
 const orderId=p.external_reference;
 const record=await prisma.paymentWebhookEvent.findUnique({where:{id:"mp-pref:"+orderId}});
 if(!record)return;
 const a=record.payload as unknown as Attempt;
 if(p.metadata.wired_attempt!==a.nonce)return;
 const reversal=["refunded","charged_back","in_mediation"].includes(p.status)||Number(p.transaction_amount_refunded)>0;
 const waiting=["pending","in_process","authorized"].includes(p.status);
 const failed=["rejected","cancelled"].includes(p.status);
 if(!waiting&&!failed&&!reversal&&p.status!=="approved")return;
 await prisma.$transaction(async tx=>{
  const order=await tx.order.findUnique({where:{id:orderId}});
  if(!order||!isMP(order.paymentProvider))return;
  const key="mp:"+id+":"+p.status+":"+String(p.transaction_amount_refunded||0);
  if(await tx.paymentWebhookEvent.findUnique({where:{id:key}}))return;
  const meta=JSON.parse(order.notes?.match(/^\[WT_META\]([\s\S]*?)\[\/WT_META\]/)?.[1]||"{}");
  const matches=onlineAllowed(meta)&&a.office===(meta.deposit===OFFICE_DEPOSIT)&&a.amount===(a.office?OFFICE_DEPOSIT:Number(order.total))&&p.currency_id==="COP"&&Number(p.transaction_amount)===a.amount&&order.shipStatus!=="CANCELLED";
  const duplicate=!!order.mpPaymentId&&order.mpPaymentId!==id;
  if((failed||waiting)&&(duplicate||order.paymentStatus!=="PENDING"||!["MP_OPEN","MP_DEPOSIT","MP_WAIT"].includes(order.paymentProvider||"")))return;
  const review=duplicate||!matches||reversal||order.paymentProvider==="MP_REVIEW"||order.paymentStatus==="REFUNDED";
  const provider=review?"MP_REVIEW":waiting?"MP_WAIT":failed?(a.office?"MP_DEPOSIT":"MP_OPEN"):a.office?"MP_DEPOSIT_PAID":"MP_PAID";
  const action="Mercado Pago · "+(review?"revisar antes de despachar":waiting?"pago en proceso":failed?"intento sin aprobar":a.office?"anticipo de $25.000 recibido · saldo contraentrega":"pago aprobado");
  await tx.paymentWebhookEvent.create({data:{id:key,orderId,event:"mp."+p.status,payload:{payment:id,status:p.status,amount:p.transaction_amount}}});
  const updated=await tx.order.updateMany({where:{id:orderId,updatedAt:order.updatedAt},data:{
    paymentProvider:provider,paymentMethod:action,mpPaymentId:duplicate?order.mpPaymentId:failed?null:id,
    paymentStatus:reversal&&!duplicate&&["refunded","charged_back"].includes(p.status)?"REFUNDED":provider==="MP_PAID"?"APPROVED":order.paymentStatus
  }});
  if(!updated.count)throw Error("concurrent update");
  await tx.orderHistory.create({data:{orderId,actor:"webhook",action}});
  await tx.notification.create({data:{type:"order",message:order.number+" · "+action}});
 },{isolationLevel:"Serializable"});
}
