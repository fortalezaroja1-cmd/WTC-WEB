import { createHash } from 'node:crypto';

export const SOURCE = 'wired-web' as const;
export type EventType = 'lead.upsert' | 'order.upsert';
export type Attribution = {
  consent: boolean;
  utmSource?: string; utmMedium?: string; utmCampaign?: string;
  utmContent?: string; utmTerm?: string; fbclid?: string; fbc?: string; fbp?: string;
};
export type Contact = { phone: string; email?: string; name?: string };
export type LeadSnapshot = Contact & {
  id: string; revision: number; occurredAt: string; attribution?: Attribution;
};
export type OrderStatus = 'pending' | 'payment_review' | 'paid' | 'cancelled' | 'fulfilled';
export type OrderSnapshot = Contact & {
  id: string; revision: number; occurredAt: string; status: OrderStatus;
  totalCOP: number; leadId?: string; attribution?: Attribution;
};
type Payload = {
  contact: Contact; attribution?: Omit<Attribution, 'consent'> & { consent: true };
  order?: { status: OrderStatus; totalCOP: number; currency: 'COP'; leadId?: string };
};
export type BridgeEvent = {
  version: 1; source: typeof SOURCE; eventId: string; type: EventType; aggregateId: string;
  revision: number; occurredAt: string; payload: Payload;
};

const sha = (s: string) => createHash('sha256').update(s).digest('hex');
export const canonicalJSON = (value: unknown): string => {
  if (value === null || typeof value === 'boolean' || typeof value === 'string') return JSON.stringify(value);
  if (typeof value === 'number' && Number.isFinite(value)) return JSON.stringify(value);
  if (Array.isArray(value)) return '[' + value.map(canonicalJSON).join(',') + ']';
  if (value && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype) {
    const obj = value as Record<string, unknown>;
    return '{' + Object.keys(obj).sort().map(k => JSON.stringify(k) + ':' + canonicalJSON(obj[k])).join(',') + '}';
  }
  throw new Error('Unsupported event value');
};
export const payloadHash = (event: BridgeEvent) => sha(canonicalJSON(event));

/** Accept Colombian mobile 3xx and fixed-line 60x numbers; reject ambiguous/foreign inputs. */
export function normalizeColombiaPhone(input: string): string {
  const str = input.trim();
  if (!/^(?:\+|00)?[0-9() .-]+$/.test(str)) throw new Error('Invalid Colombian phone');
  const digits = str.replace(/[^0-9]/g, '');
  let local: string;
  if (str.startsWith('+')) {
    if (!digits.startsWith('57') || digits.length !== 12) throw new Error('Invalid Colombian phone');
    local = digits.slice(2);
  } else if (str.startsWith('00')) {
    if (!digits.startsWith('0057') || digits.length !== 14) throw new Error('Invalid Colombian phone');
    local = digits.slice(4);
  } else if (digits.length === 12 && digits.startsWith('57')) local = digits.slice(2);
  else local = digits;
  if (!/^(?:3\d{9}|60[1-8]\d{7})$/.test(local)) throw new Error('Invalid Colombian phone');
  return '+57' + local;
}
function bounded(value: string, max: number): string {
  const s = value.trim();
  if (!s || s.length > max || /[\x00-\x1f\x7f]/.test(s)) throw new Error('Invalid event field');
  return s;
}
function identity(input: string): string {
  const s = bounded(input, 128);
  if (!/^[A-Za-z0-9][A-Za-z0-9._:-]*$/.test(s)) throw new Error('Invalid source identity');
  return s;
}
function contact(input: Contact): Contact {
  const result: Contact = { phone: normalizeColombiaPhone(input.phone) };
  if (input.name !== undefined) result.name = bounded(input.name, 180);
  if (input.email !== undefined) {
    const value = bounded(input.email, 254).toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) throw new Error('Invalid email');
    result.email = value;
  }
  return result;
}
function attribution(input?: Attribution): Payload['attribution'] {
  if (input?.consent !== true) return undefined;
  const out: NonNullable<Payload['attribution']> = { consent: true };
  for (const k of ['utmSource', 'utmMedium', 'utmCampaign', 'utmContent', 'utmTerm', 'fbclid', 'fbc', 'fbp'] as const) {
    if (input[k] !== undefined) out[k] = bounded(input[k], 512);
  }
  return out;
}
function base(type: EventType, input: LeadSnapshot | OrderSnapshot): BridgeEvent {
  const aggregateId = identity(input.id);
  if (!Number.isInteger(input.revision) || input.revision < 1 || input.revision > 2147483647) throw new Error('Invalid revision');
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/.test(input.occurredAt)) throw new Error('Invalid occurrence time');
  const occurredAt = new Date(input.occurredAt).toISOString();
  const eventId = sha(canonicalJSON([1,SOURCE,type,aggregateId,input.revision]));
  const payload: Payload = { contact: contact(input) };
  const ad = attribution(input.attribution);
  if (ad) payload.attribution = ad;
  return { version:1, source:SOURCE, eventId, type, aggregateId, revision:input.revision, occurredAt, payload };
}
export function leadEvent(input: LeadSnapshot): BridgeEvent {
  return base('lead.upsert', input);
}
export function orderEvent(input: OrderSnapshot): BridgeEvent {
  if (!(['pending','payment_review','paid','cancelled','fulfilled'] as const).includes(input.status)) throw new Error('Invalid order status');
  if (!Number.isSafeInteger(input.totalCOP) || input.totalCOP < 0) throw new Error('Invalid COP amount');
  const event = base('order.upsert', input);
  event.payload.order = { status: input.status, totalCOP: input.totalCOP, currency: 'COP' };
  if (input.leadId !== undefined) event.payload.order.leadId = identity(input.leadId);
  return event;
}
