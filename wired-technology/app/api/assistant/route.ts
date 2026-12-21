import { getPublicPrice, formatCOP, quoteOnly, isInventoryTracked } from "@/lib/utils";
import { randomUUID } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { ensureCrmTables } from "@/lib/crm";
import { simulateSalesAgent, type SalesAgentSimulationState } from "@/lib/sales-agent-simulator";

export const dynamic = "force-dynamic";

async function saveWebLead(state:any, text:string, reply:string) {
  const interest=state?.productName || state?.sku || state?.product || null;
  const buying=Boolean(state?.awaitingConfirmation || state?.qty || state?.city || state?.customerName || state?.address);
  if(!buying || !interest) return null;
  await ensureCrmTables();
  const sessionId=String(state?.webLeadId || randomUUID());
  const identity=`WEB:${sessionId}`;
  const rows=await prisma.$queryRawUnsafe<any[]>(
    `INSERT INTO "Lead" ("id","whatsappId","externalContactId","channel","source","status","name","lastMessageText","lastMessageAt","lastInboundAt","createdAt","updatedAt")
     VALUES ($1,$2,$2,'WEB','WEB_ASSISTANT','NEW',$3,$4,NOW(),NOW(),NOW(),NOW())
     ON CONFLICT ("whatsappId") DO UPDATE SET "name"=COALESCE(EXCLUDED."name","Lead"."name"),"lastMessageText"=EXCLUDED."lastMessageText","lastMessageAt"=NOW(),"lastInboundAt"=NOW(),"updatedAt"=NOW()
     RETURNING "id"`,
    sessionId,identity,state?.customerName||null,text
  );
  const leadId=rows[0]?.id; if(!leadId)return null;
  await prisma.$executeRawUnsafe(
    `INSERT INTO "CrmActivity" ("id","leadId","type","text","meta","createdAt") VALUES ($1,$2,'WEB_AGENT',$3,$4::jsonb,NOW())`,
    randomUUID(),leadId,`Interés detectado por asistente: ${interest}`,JSON.stringify({interest,qty:state?.qty||null,city:state?.city||null,reply})
  );
  return {leadId,webLeadId:sessionId};
}

export async function GET(){
  try{
    await prisma.product.findFirstOrThrow({where:{status:"PUBLISHED"},select:{id:true}});
    return NextResponse.json({available:true},{headers:{"Cache-Control":"no-store"}});
  }catch{return NextResponse.json({available:false},{status:503})}
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null);
    const text = typeof body?.text === "string" ? body.text.trim() : "";
    const state = body?.state && typeof body.state === "object" ? body.state as SalesAgentSimulationState : undefined;
    if (!text) return NextResponse.json({ error: "Escribe un mensaje" }, { status: 400 });

    const q:string=text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"");
    const reply=(message:string,links?:{slug:string;name:string}[])=>NextResponse.json({reply:message,state:state||{},links});
    if(/pago en linea|pagar en linea|iion|transferencia/.test(q))return reply("Elige Iion Pay para pagar en línea. A domicilio recibirás el enlace al confirmar el flete. Para transferencia, solicita los datos y envía el comprobante por WhatsApp. El pago completo anticipado no lleva recargo. En oficina abonas $25.000 y el saldo se paga contraentrega con el 4 % sobre productos.");
    if(/oficina|contra.?entrega|envio|domicilio|recog|retiro|recargo|flete|recaudo|anticipo|pago en linea/.test(q)){
      return reply("En Wired recoges sin envío ni recargo. A domicilio y en oficina, la contraentrega suma el 4 % de los productos. Para oficina abonas $25.000 y se descuentan del total. El pago completo anticipado no tiene recargo. Confirmamos el flete según destino.");
    }
    if(/^(hola|buenas|buenos dias|buenas tardes|buenas noches)[ !.]*$/.test(q))return reply(body.agent==="Mateo"?"Hola, soy Mateo. ¿Qué producto quieres buscar?":body.agent==="Sara"?"Hola, soy Sara. ¿Prefieres domicilio, oficina o recoger en Wired?":"Hola, soy Paula. ¿Qué estás buscando y cuántas unidades necesitas?");
    if(body.agent==="Sara")return reply("¿Necesitas confirmar una entrega? Usa WhatsApp con tu número de pedido y municipio. El equipo verifica la guía y la cobertura.");
    if(body.agent==="Mateo"||(!(state as any)?.sku && /precio|cuanto cuesta|buscar|cotizar|alambre|cable|bombillo|panel led|interruptor|bisturi/.test(q))){
      const words=q.match(/[a-z0-9]+/g)?.filter(w=>!["el","la","en","de","del","un","una","los","las","hay","para","precio","cuanto","cuesta","buscar","cotizar","quiero","me","vale","tienen","necesito","por","favor","hola","ver","disponibilidad"].includes(w)).slice(0,6)||[];
      if(!words.length)return reply("Escríbeme el producto y la medida, por ejemplo alambre 12.");
      const products=await prisma.product.findMany({where:{status:"PUBLISHED"},select:{slug:true,name:true,sku:true,price:true,stock:true,variants:{where:{active:true},select:{price:true,stock:true}}}});
      const found=products.filter(p=>{
        const label=(p.name+" "+p.sku).normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
        return words.every(w=>/^\d+$/.test(w)?label.split(/\D+/).includes(w):label.includes(w))&&(!isInventoryTracked(p.sku)||Number(p.stock)>0||p.variants.some(v=>Number(v.stock)>0));
      }).slice(0,4);
      if(!found.length)return reply("No encontré esa combinación. Prueba solo con el nombre o el código del producto.");
      return reply("Estas son las referencias del catálogo. Abre una para revisar sus opciones.",found.map(p=>{
        const prices=p.variants.length?p.variants.map(v=>Number(v.price)):[Number(p.price)];
        const price=getPublicPrice(Math.min(...prices),p.sku);
        return {slug:p.slug,name:p.name+" · "+(price>0?((p.variants.length||quoteOnly(p.sku)?"Desde ":"")+formatCOP(price)):"Cotizar")};
      }));
    }
    const result = await simulateSalesAgent({ text, state });
    const next:any={...(result.decision.state||{})};
    const captured=await saveWebLead(next,text,result.decision.reply);
    if(captured) next.webLeadId=captured.webLeadId;

    return NextResponse.json({
      ok:true,
      reply:result.decision.reply,
      state:next,
      decision:result.decision,
      leadId:captured?.leadId||null
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error: any) {
    console.error("[WIRED_ASSISTANT]", error);
    return NextResponse.json({ error: error?.message || "No se pudo ejecutar el asistente" }, { status: 500 });
  }
}