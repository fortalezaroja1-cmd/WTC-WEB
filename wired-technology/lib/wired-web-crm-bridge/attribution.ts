import type { Attribution } from "./events";

const marketingKeys = ["utmSource","utmMedium","utmCampaign","utmContent","utmTerm"] as const;
const allowed = new Set<string>([...marketingKeys,"fbclid","fbc","fbp","capturedAt","consent","consentVersion"]);
const journey = 30 * 60 * 1000;
const clickPattern = /^[A-Za-z0-9_-]{1,450}$/;
const tagPattern = /^[\p{L}\p{M}\p{N} ._-]{1,100}$/u;

export type AttributionRequest = {
  url: string;
  cookies: { getAll(name: string): { value: string }[] };
  input: unknown;
};

/** Only synthetic, local integration. A client preference is not proof of
 * server-side consent. Do not use this output as permission to contact Meta. */
export function readQaAttribution(req: AttributionRequest | undefined, now: number, env: NodeJS.ProcessEnv): Attribution | undefined {
  if (!req || env.WIRED_ATTRIBUTION_QA !== "isolated-local" ||
      env.NEXT_PUBLIC_WIRED_ATTRIBUTION_QA !== "isolated-local" ||
      env.WIRED_WEB_CRM_BRIDGE_SCOPE !== "isolated-local" || env.WIRED_WEB_CRM_BRIDGE_ENQUEUE !== "true" ||
      env.VERCEL || env.VERCEL_ENV || env.VERCEL_TARGET_ENV || env.NODE_ENV === "production") return;
  try {
    const url = new URL(req.url);
    if (!["https:", "http:"].includes(url.protocol) || url.hostname !== "localhost" ||
        url.username || url.password || url.pathname !== "/api/orders") return;
    if (!req.input || typeof req.input !== "object" || Object.getPrototypeOf(req.input)!==Object.prototype) return;
    const x = req.input as Record<string, unknown>;
    if (Object.keys(x).some(k=>!allowed.has(k)) || x.consent!==true || x.consentVersion!=="v2") return;
    const t = x.capturedAt;
    if (typeof t!=="number" || !Number.isSafeInteger(t) || !Number.isSafeInteger(now) ||
        t <= 0 || now < t || now - t >= journey) return;
    const result: Attribution = {consent:true,consentVersion:"v2",capturedAt:t};
    for(const k of marketingKeys){
      const val=x[k];
      if(val===undefined) continue;
      if(typeof val!=="string" || val.trim()!==val || !tagPattern.test(val) ||
         /(?:\p{N}[ ._-]*){7,}/u.test(val) || /(?:https?|www)\./i.test(val)) return;
      result[k]=val;
    }
    if (x.fbclid!==undefined) {
      if (typeof x.fbclid!=="string" || !clickPattern.test(x.fbclid) || /^[0-9]+$/.test(x.fbclid) || /^(?:[0-9][_ -]*){7,}$/.test(x.fbclid)) return;
      result.fbclid=x.fbclid;
    }
    if (!result.fbclid && !marketingKeys.some(k=>result[k])) return;
    for(const k of ["fbc","fbp"] as const){
      if(x[k]===undefined) continue;
      const v=x[k];
      if(typeof v!=="string" || v.length>512) return;
      const tokens = /^fb\.[01]\.(\d{13})\.([A-Za-z0-9_-]{1,450})$/.exec(v);
      if(!tokens || Number(tokens[1]) > now) return;
      const exact=req.cookies.getAll("_"+k);
      if(exact.length!==1 || exact[0]?.value!==v) return;
      if(k==="fbc" && (!result.fbclid || result.fbclid!==tokens[2])) return;
      if(k==="fbp" && !/^\d{1,30}$/.test(tokens[2] ?? "")) return;
      result[k]=v;
    }
    return result;
  } catch {
    // Attribution is optional. A broken marketing field cannot stop a sale.
    return;
  }
}
