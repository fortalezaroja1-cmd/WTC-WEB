import { orderEvent } from "./events";
import { enqueue, fromPrisma } from "./outbox";

/** Candidate staging only. No Vercel deployment (preview or production), no network, no worker. */
export function bridgeEnqueueEnabled(env: NodeJS.ProcessEnv = process.env): boolean {
  return env.WIRED_WEB_CRM_BRIDGE_ENQUEUE === "true" &&
    env.WIRED_WEB_CRM_BRIDGE_SCOPE === "isolated-local" &&
    !env.VERCEL && !env.VERCEL_ENV && !env.VERCEL_TARGET_ENV;
}

type OrderAtCreation = { id: string; createdAt: Date; total: { toString(): string }; paymentStatus: string };
type ConfirmedCheckoutContact = { phone: string };
/** Call only for newly inserted order, within its Prisma transaction. Off by default. */
export async function enqueueCreatedOrder(
  tx: Parameters<typeof fromPrisma>[0],
  order: OrderAtCreation,
  customer: ConfirmedCheckoutContact,
  env: NodeJS.ProcessEnv = process.env,
): Promise<"disabled" | "inserted" | "duplicate"> {
  if (!bridgeEnqueueEnabled(env)) return "disabled";
  // This event is an order creation, never evidence of paid purchase or CAPI conversion.
  if (order.paymentStatus !== "PENDING") throw new Error("Unexpected payment state at order creation");
  const totalCOP = Number(order.total.toString());
  // Do not silently round, add marketing data, or infer attribution from request body.
  return enqueue(fromPrisma(tx), orderEvent({
    id: order.id,
    revision: 1,
    occurredAt: order.createdAt.toISOString(),
    phone: customer.phone,
    totalCOP,
    status: "pending",
  }));
}
