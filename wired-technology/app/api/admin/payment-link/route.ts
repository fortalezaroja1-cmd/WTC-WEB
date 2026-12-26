import {NextRequest,NextResponse} from "next/server";
import {prisma} from "@/lib/db";
import {getSession} from "@/lib/auth";
import {enabled,prepare} from "@/lib/mp-checkout";
import {onlineAllowed} from "@/lib/checkout-terms";
export async function POST(req:NextRequest){
 const u=await getSession();
 if(!u||u.role!=="ADMIN"&&!u.permissions?.includes("orders.manage"))return new Response(null,{status:403});
 const fail=(error:string)=>NextResponse.json({error},{status:409});
 if(!enabled)return fail("Mercado Pago aún no está habilitado para generar enlaces.");
 try{
  const {orderId}=await req.json();
  const order=await prisma.order.findUnique({where:{id:orderId}});
  const meta=JSON.parse(order?.notes?.match(/^\[WT_META\]([\s\S]*?)\[\/WT_META\]/)?.[1]||"{}");
  if(!order||!onlineAllowed(meta)||meta.deposit||meta.paymentChoice!=="IION"||meta.deliveryPending)return fail("Verifica el método, inventario y dirección. Los pedidos con dirección pendiente se pagan en el checkout original.");
  return await prepare(order,false);
 }catch{return fail("No se pudo generar el enlace de pago.")}
}