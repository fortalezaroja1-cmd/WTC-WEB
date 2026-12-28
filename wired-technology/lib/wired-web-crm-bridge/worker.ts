import { acknowledge, claimOne, fail, type ErrorCode, type SqlClient } from './outbox';
import { type DeliveryEvent } from './events';

/** Endpoint must acknowledge only after CRM commits its own inbox/idempotency record and actual CRM mutation. */
export type DeliveryResult = { kind: 'accepted'|'duplicate'; eventId: string }
  | { kind: 'retry'|'permanent'; code: ErrorCode; retryAfterMs?: number };
export type Deliver = (event: DeliveryEvent, signal: AbortSignal) => Promise<DeliveryResult>;
export type WorkerResult = 'idle'|'sent'|'retry'|'dead'|'lease-lost';

export function retryDelay(eventId: string, attempts: number, retryAfterMs?: number): number {
  const exponential = Math.min(3_600_000, 5_000 * 2 ** Math.min(20, attempts - 1));
  const jitter = parseInt(eventId.slice(0,8),16) % Math.max(1, Math.floor(exponential/5));
  const requested = Number.isFinite(retryAfterMs) ? Math.max(0,Math.min(86_400_000,Math.floor(retryAfterMs!))) : 0;
  return Math.max(requested,Math.min(3_600_000,exponential+jitter));
}

async function withTimeout(deliver: Deliver, event: DeliveryEvent, timeoutMs: number): Promise<DeliveryResult> {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      Promise.resolve().then(()=>deliver(event,controller.signal)).catch((): DeliveryResult=>({kind:'retry',code:'NETWORK'})),
      new Promise<DeliveryResult>(resolve => { timer = setTimeout(()=>{
        controller.abort(); resolve({kind:'retry',code:'TIMEOUT'});
      },timeoutMs); })
    ]);
  } finally { if (timer) clearTimeout(timer); }
}

/** Run from a supervised durable scheduler. No credentials, endpoints or background process are enabled here. */
export async function runOnce(db: SqlClient, deliver: Deliver, settings: { leaseMs?: number; timeoutMs?: number } = {}): Promise<WorkerResult> {
  const leaseMs = settings.leaseMs ?? 60_000;
  const timeoutMs = settings.timeoutMs ?? 20_000;
  if (!Number.isInteger(timeoutMs) || timeoutMs < 1 || timeoutMs + 50 >= leaseMs) throw new Error('Timeout must be shorter than lease');
  const claim = await claimOne(db,leaseMs);
  if (!claim) return 'idle';
  const result = await withTimeout(deliver,claim.event,timeoutMs);
  if ((result.kind==='accepted' || result.kind==='duplicate') && result.eventId===claim.event.eventId)
    return await acknowledge(db,claim) ? 'sent' : 'lease-lost';
  const options = result.kind==='retry' || result.kind==='permanent'
    ? {code:result.code,permanent:result.kind==='permanent',delayMs:retryDelay(claim.event.eventId,claim.attempts,result.retryAfterMs)}
    : {code:'INVALID_ACK' as const,delayMs:retryDelay(claim.event.eventId,claim.attempts)};
  if (!await fail(db,claim,options)) return 'lease-lost';
  return ('permanent' in options && options.permanent) || claim.attempts>=claim.maxAttempts ? 'dead' : 'retry';
}
