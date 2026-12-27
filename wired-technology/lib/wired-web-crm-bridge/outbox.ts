import { randomUUID } from 'node:crypto';
import { canonicalJSON, payloadHash, type BridgeEvent } from './events';

export type SqlValue = string | number | boolean | Date | null;
export interface SqlClient {
  query<T extends Record<string, unknown>>(sql: string, values?: SqlValue[]): Promise<{rows: T[]}>;
}
/** Pass actual Prisma TransactionClient for enqueue; never the global client inside source writes. */
export function fromPrisma(tx: { $queryRawUnsafe<T>(sql: string, ...values: SqlValue[]): Promise<T> }): SqlClient {
  return { async query<T extends Record<string, unknown>>(sql: string, values: SqlValue[] = []) {
    return { rows: await tx.$queryRawUnsafe<T[]>(sql, ...values) };
  } };
}

const TABLE = 'public.wired_web_crm_outbox';
export async function enqueue(tx: SqlClient, event: BridgeEvent): Promise<'inserted' | 'duplicate'> {
  const hash = payloadHash(event);
  const result = await tx.query<{event_id: string}>(`
    INSERT INTO ${TABLE} (event_id,event_type,aggregate_id,revision,payload,payload_hash)
    VALUES ($1,$2,$3,$4,$5::jsonb,$6)
    ON CONFLICT (event_id) DO NOTHING RETURNING event_id`,
    [event.eventId,event.type,event.aggregateId,event.revision,canonicalJSON(event),hash]);
  if (result.rows.length) return 'inserted';
  const existing = await tx.query<{payload_hash: string}>(`SELECT payload_hash FROM ${TABLE} WHERE event_id=$1`, [event.eventId]);
  if (existing.rows[0]?.payload_hash !== hash) throw new Error('Idempotency conflict: same source event has different content');
  return 'duplicate';
}

export type Claimed = { event: BridgeEvent; token: string; attempts: number; maxAttempts: number };
type ClaimedRow = { payload: BridgeEvent; lease_token: string; attempts: number; max_attempts: number; payload_hash: string };
export async function claimOne(db: SqlClient, leaseMs = 60_000): Promise<Claimed | null> {
  if (!Number.isInteger(leaseMs) || leaseMs < 100 || leaseMs > 900_000) throw new Error('Invalid lease duration');
  const token = randomUUID();
  const result = await db.query<ClaimedRow>(`
    WITH exhausted AS (
      UPDATE ${TABLE} SET state='dead',lease_token=NULL,lease_until=NULL,last_error_code='LEASE_EXHAUSTED'
        WHERE state='processing' AND lease_until <= clock_timestamp() AND attempts >= max_attempts
      RETURNING event_id
    ), candidate AS (
      SELECT event_id FROM ${TABLE}
        WHERE attempts < max_attempts AND ((state='pending' AND available_at <= clock_timestamp())
            OR (state='processing' AND lease_until <= clock_timestamp()))
        ORDER BY available_at,event_id LIMIT 1 FOR UPDATE SKIP LOCKED
    )
    UPDATE ${TABLE} o SET state='processing',lease_token=$1::uuid,
      lease_until=clock_timestamp()+($2::integer * interval '1 millisecond'),attempts=o.attempts+1
      FROM candidate WHERE o.event_id=candidate.event_id
      RETURNING o.payload,o.lease_token::text,o.attempts,o.max_attempts,o.payload_hash`, [token,leaseMs]);
  const row = result.rows[0];
  if (!row) return null;
  if (payloadHash(row.payload) !== row.payload_hash) {
    // Do not transmit corrupt content. It will be reclaimed/dead-lettered by the bounded lease policy.
    throw new Error('Outbox payload integrity failure');
  }
  return {event:row.payload,token:row.lease_token,attempts:row.attempts,maxAttempts:row.max_attempts};
}
export async function acknowledge(db: SqlClient, claim: Claimed): Promise<boolean> {
  const result = await db.query<{event_id: string}>(`
    UPDATE ${TABLE} SET state='sent',delivered_at=clock_timestamp(),lease_token=NULL,lease_until=NULL,last_error_code=NULL
      WHERE event_id=$1 AND state='processing' AND lease_token=$2::uuid AND lease_until>clock_timestamp()
      RETURNING event_id`, [claim.event.eventId,claim.token]);
  return result.rows.length === 1;
}
export type ErrorCode = 'NETWORK'|'TIMEOUT'|'RATE_LIMIT'|'REMOTE_5XX'|'INVALID_ACK'|'AUTH'|'INVALID_PAYLOAD'|'CONFLICT'|'REJECTED';
const ERROR_CODES: readonly ErrorCode[] = ['NETWORK','TIMEOUT','RATE_LIMIT','REMOTE_5XX','INVALID_ACK','AUTH','INVALID_PAYLOAD','CONFLICT','REJECTED'];
export async function fail(db: SqlClient, claim: Claimed, options: { code: ErrorCode; permanent?: boolean; delayMs: number }): Promise<boolean> {
  if (!ERROR_CODES.includes(options.code) || !Number.isInteger(options.delayMs) || options.delayMs < 0 || options.delayMs > 86_400_000) throw new Error('Invalid failure classification');
  const dead = options.permanent === true || claim.attempts >= claim.maxAttempts;
  const result = await db.query<{event_id: string}>(`
    UPDATE ${TABLE} SET state=CASE WHEN $3::boolean THEN 'dead' ELSE 'pending' END,
      available_at=clock_timestamp()+($4::integer * interval '1 millisecond'),last_error_code=$5,
      lease_token=NULL,lease_until=NULL
      WHERE event_id=$1 AND state='processing' AND lease_token=$2::uuid AND lease_until>clock_timestamp()
      RETURNING event_id`, [claim.event.eventId,claim.token,dead,options.delayMs,options.code]);
  return result.rows.length === 1;
}
