import { createHmac } from 'node:crypto';
import { canonicalJSON } from './events';
import { type Deliver, type DeliveryResult } from './worker';

function retryAfter(value: string|null, now: number): number|undefined {
  if (!value) return undefined;
  const ms=/^\d+$/.test(value) ? Number(value)*1000 : Date.parse(value)-now;
  return Number.isFinite(ms) ? Math.max(0,Math.min(86_400_000,Math.floor(ms))) : undefined;
}
async function boundedJSON(response: Response): Promise<unknown> {
  if (!response.body) return null;
  const reader=response.body.getReader();
  let total=0;const parts:Uint8Array[]=[];
  try {
    for (;;) {
      const {done,value}=await reader.read();if(done) break;
      total+=value.byteLength;if(total>4096){await reader.cancel();return null;}
      parts.push(value);
    }
    return JSON.parse(Buffer.concat(parts).toString('utf8'));
  }catch{return null;}finally{reader.releaseLock();}
}

/** Proposed authenticated receiver contract. Configure only after CRM owner confirms URL, signer and semantics. */
export function createSignedHttpTransport(config: {
  endpoint: string; allowedOrigin: string; signingKey: string; fetchImpl?: typeof fetch; now?: ()=>number;
}): Deliver {
  const endpoint=new URL(config.endpoint), origin=new URL(config.allowedOrigin);
  if(endpoint.protocol!=='https:' || origin.protocol!=='https:' || endpoint.origin!==origin.origin ||
    endpoint.username || endpoint.password || endpoint.search || endpoint.hash ||
    endpoint.pathname==='/' || origin.pathname!=='/' || origin.username || origin.password || origin.search || origin.hash)
    throw new Error('Invalid approved CRM HTTPS endpoint');
  if(Buffer.byteLength(config.signingKey,'utf8')<32) throw new Error('Signing key must be an independently provisioned secret (minimum 32 bytes)');
  const send=config.fetchImpl??fetch;
  const now=config.now??Date.now;
  return async (event,signal): Promise<DeliveryResult>=>{
    const body=canonicalJSON(event);
    const timestamp=String(Math.floor(now()/1000));
    const signature=createHmac('sha256',config.signingKey).update('wired-web-crm-v1\n'+timestamp+'\n'+event.eventId+'\n'+body,'utf8').digest('hex');
    let res:Response;
    try {
      res=await send(endpoint.toString(),{method:'POST',redirect:'error',cache:'no-store',signal,headers:{
        'content-type':'application/json','idempotency-key':event.eventId,'x-wired-timestamp':timestamp,'x-wired-signature':'sha256='+signature
      },body});
    }catch{return {kind:'retry',code:'NETWORK'};}
    if(res.ok){
      const ack=await boundedJSON(res) as {status?:unknown;eventId?:unknown}|null;
      if(ack && (ack.status==='accepted'||ack.status==='duplicate') && ack.eventId===event.eventId)
        return {kind:ack.status,eventId:event.eventId};
      return {kind:'retry',code:'INVALID_ACK'};
    }
    // Do not read/log arbitrary remote error bodies; they can contain PII or credentials.
    const wait=retryAfter(res.headers.get('retry-after'),now());
    if(res.status===429) return {kind:'retry',code:'RATE_LIMIT',retryAfterMs:wait};
    if(res.status===408) return {kind:'retry',code:'TIMEOUT',retryAfterMs:wait};
    if(res.status>=500) return {kind:'retry',code:'REMOTE_5XX',retryAfterMs:wait};
    if(res.status===401||res.status===403) return {kind:'permanent',code:'AUTH'};
    if(res.status===409) return {kind:'permanent',code:'CONFLICT'};
    if(res.status===400||res.status===422) return {kind:'permanent',code:'INVALID_PAYLOAD'};
    return {kind:'permanent',code:'REJECTED'};
  };
}
