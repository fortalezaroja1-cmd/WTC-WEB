import { depositPaid, depositOpen, depositReview, OFFICE_DEPOSIT } from "@/lib/checkout-terms";
import { NextRequest, NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { prisma } from "@/lib/db";
import { verifyIionWebhook } from "@/lib/iion";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const raw = await req.text();
  if (!verifyIionWebhook(raw, req.headers)) return NextResponse.json({ error: "Firma inválida" }, { status: 401 });
  let body: any;
  try { body = JSON.parse(raw); } catch { return NextResponse.json({ error: "JSON inválido" }, { status: 400 }); }
  const event = String(body.event || req.headers.get("x-iion-event-type") || "");
  const paymentId = String(body.data?.id || "");
  const reference = String(body.data?.reference || "");
  if (!event || (!paymentId && !reference)) return NextResponse.json({ error: "Evento incompleto" }, { status: 400 });
  // iion pay no garantiza un ID de evento en el cuerpo. El hash del cuerpo crudo
  // hace que los reintentos del mismo aviso sean idempotentes.
  const eventId = createHash("sha256").update(raw).digest("hex");

  const order = await prisma.order.findFirst({ where: paymentId ? { iionPaymentId: paymentId } : { number: reference.replace(/^ANT-/, "") } });
  try {
    await prisma.$transaction(async (tx) => {
      await tx.paymentWebhookEvent.create({ data: { id: eventId, event, orderId: order?.id, payload: body } });
      if (!order||order.paymentProvider?.startsWith("MP_")) return;
      if (order.paymentProvider?.startsWith("IION_DEPOSIT") || reference.startsWith("ANT-")) {
        if (order.paymentProvider !== depositOpen && order.paymentProvider !== depositPaid) return;
        const success = event === "payment.completed";
        const reversal = ["payment.refunded","payment.partially_refunded","payment.chargeback"].includes(event);
        const failed = ["payment.failed","payment.expired","payment.cancelled"].includes(event);
        if (!success && !reversal && !failed) return;
        const valid = success && paymentId === order.iionPaymentId &&
          (!reference || reference === "ANT-" + order.number) &&
          Number(body.data?.baseAmount ?? body.data?.amount) === OFFICE_DEPOSIT &&
          (!body.data?.currency || body.data.currency === "COP") && order.shipStatus !== "CANCELLED";
        const action = valid ? "Anticipo recibido $25.000 · cobrar saldo contraentrega" : "Revisar anticipo antes de despachar · " + event;
        const changed = await tx.order.updateMany({where:{id:order.id, paymentProvider:reversal ? {in:[depositOpen,depositPaid]} : depositOpen},data:{
          paymentProvider:valid ? depositPaid : depositReview, paymentMethod:action, iionCollectUrl:null, iionExpiresAt:null
        }});
        if (changed.count) {
          await tx.orderHistory.create({data:{orderId:order.id, action,actor:"webhook"}});
          await tx.notification.create({data:{type:"order",message:order.number + " · " + action}});
        }
        return;
      }
      const data: any = { history: { create: { action: `iion pay: ${event}`, actor: "webhook" } } };
      if (["payment.completed", "payment.confirmed"].includes(event)) data.paymentStatus = "APPROVED";
      if (["payment.failed", "payment.expired", "payment.cancelled"].includes(event)) data.paymentStatus = "REJECTED";
      if (["payment.refunded", "payment.partially_refunded", "payment.chargeback"].includes(event)) data.paymentStatus = "REFUNDED";
      await tx.order.update({ where: { id: order.id }, data });
    });
  } catch (error: any) {
    if (error?.code !== "P2002") throw error;
  }
  return NextResponse.json({ received: true });
}
