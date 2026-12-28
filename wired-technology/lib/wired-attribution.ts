"use client";

import { hasMetaConsent, META_CONSENT_KEY } from "./meta-events";

export const WIRED_ATTRIBUTION_KEY = "wt_attribution_qa_v1";
export const WIRED_ATTRIBUTION_TTL_MS = 30 * 60 * 1000;
export const WIRED_ATTRIBUTION_CONSENT_VERSION = "v2";
const LEGACY_ORIGIN = "wt_order_origin";
const ENDED = "!ended"; // no identifying data; stops renewal of the same landing after expiry/consumption
const UTM = {
  utm_source: "utmSource", utm_medium: "utmMedium", utm_campaign: "utmCampaign",
  utm_content: "utmContent", utm_term: "utmTerm",
} as const;
type UtmKey = typeof UTM[keyof typeof UTM];
type Campaign = Partial<Record<UtmKey, string>> & { fbclid?: string };
export type WiredAttribution = Campaign & {
  fbc?: string; fbp?: string;
  consent: true; capturedAt: number; consentVersion: "v2";
};
let consentRevokedLocally = false;
// Retain only the two campaign labels in memory while this document is still open.
// No cookie, click, user identifier or order data survives consumption here.
let consumedLabels: {source?:string;campaign?:string;until:number} | undefined;

export function wiredAttributionQaEnabled(): boolean {
  return typeof window !== "undefined" &&
    process.env.NEXT_PUBLIC_WIRED_ATTRIBUTION_QA === "isolated-local" &&
    window.location.hostname === "localhost";
}
function clearLegacyOrigin() {
  try { window.localStorage.removeItem(LEGACY_ORIGIN); } catch {}
}
function removeRecord() {
  consumedLabels = undefined;
  try { window.sessionStorage.removeItem(WIRED_ATTRIBUTION_KEY); } catch {}
}
function endRecord() {
  removeRecord();
  try { window.sessionStorage.setItem(WIRED_ATTRIBUTION_KEY, ENDED); } catch {}
}
function clearData() { removeRecord(); clearLegacyOrigin(); }

export function revokeWiredAttribution() {
  if (!wiredAttributionQaEnabled()) return;
  consentRevokedLocally = true;
  clearData();
}
export function acceptWiredAttribution() {
  if (!wiredAttributionQaEnabled()) return;
  if (!hasMetaConsent()) { revokeWiredAttribution(); return; }
  consentRevokedLocally = false;
  captureWiredAttribution();
}
export function handleWiredConsentStorage(event: Pick<StorageEvent, "key" | "newValue">) {
  if (!wiredAttributionQaEnabled() || (event.key !== META_CONSENT_KEY && event.key !== null)) return;
  if (event.key === META_CONSENT_KEY && event.newValue === "accepted" && hasMetaConsent()) acceptWiredAttribution();
  else revokeWiredAttribution();
}
function consentOK(): boolean {
  // Fail closed if advertised consent is absent, storage unreadable or rejection failed to persist.
  if (consentRevokedLocally || !hasMetaConsent()) { clearData(); return false; }
  return true;
}
function cleanUtm(value: unknown): string | undefined {
  if (typeof value !== "string" || value.length > 100 || !/^[\p{L}\p{M}\p{N} ._-]+$/u.test(value)) return;
  const cleaned = value.trim().normalize("NFC").replace(/ +/g, " ");
  if (!cleaned || cleaned.length > 100 || /(?:www|https?)\./i.test(cleaned)) return;
  // Conservatively reject number runs that could represent a phone (separators included).
  if (/(?:\p{N}[ ._-]*){7,}/u.test(cleaned)) return;
  return cleaned;
}
function cleanClick(value: unknown): string | undefined {
  if (typeof value !== "string" || !/^[A-Za-z0-9_-]{1,450}$/.test(value) || /^\d+$/.test(value) || /^(?:[0-9][_ -]*){7,}$/.test(value)) return;
  return value;
}
function cleanFbc(value: unknown, click?: string): string | undefined {
  if (!click || typeof value !== "string") return;
  const m = /^fb\.[01]\.(\d{13})\.([A-Za-z0-9_-]{1,450})$/.exec(value);
  if (m && Number(m[1]) <= Date.now() && m[2] === click) return value;
}
function cleanFbp(value: unknown): string | undefined {
  if (typeof value !== "string") return;
  const m = /^fb\.[01]\.(\d{13})\.\d{1,30}$/.exec(value);
  if (m && Number(m[1]) <= Date.now()) return value;
}
function landing(search: string): {kind:"none"|"invalid"|"campaign"; campaign?: Campaign} {
  const params = new URLSearchParams(search);
  const campaign: Campaign = {};
  let signaled = params.has("origen");
  for (const [param, key] of Object.entries(UTM) as [keyof typeof UTM,UtmKey][]) {
    if (!params.has(param)) continue;
    signaled = true;
    const all = params.getAll(param), value = all.length === 1 ? cleanUtm(all[0]) : undefined;
    if (!value) return {kind:"invalid"};
    campaign[key] = value;
  }
  if (params.has("fbclid")) {
    signaled = true;
    const all = params.getAll("fbclid"), value = all.length === 1 ? cleanClick(all[0]) : undefined;
    if (!value) return {kind:"invalid"};
    campaign.fbclid = value;
  }
  if (!Object.keys(campaign).length) return {kind:signaled ? "invalid" : "none"};
  return {kind:"campaign",campaign};
}
const campaignKeys = [...Object.values(UTM),"fbclid"] as const;
const allowedKeys = new Set<string>([...campaignKeys,"fbc","fbp","consent","capturedAt","consentVersion"]);
function sameCampaign(a: Campaign,b: Campaign) { return campaignKeys.every(k=>a[k]===b[k]); }
type ReadResult = {record?:WiredAttribution; ended?:boolean};
function readRecord(now: number): ReadResult {
  try {
    const raw = window.sessionStorage.getItem(WIRED_ATTRIBUTION_KEY);
    if (!raw) return {};
    if (raw === ENDED) return {ended:true};
    if (raw.length > 4096) { endRecord(); return {ended:true}; }
    const r: unknown = JSON.parse(raw);
    if (!r || typeof r !== "object" || Array.isArray(r)) { endRecord(); return {ended:true}; }
    const a = r as Record<string,unknown>;
    if (Object.keys(a).some(k=>!allowedKeys.has(k))
      || a.consent !== true || a.consentVersion !== WIRED_ATTRIBUTION_CONSENT_VERSION
      || typeof a.capturedAt !== "number" || !Number.isSafeInteger(a.capturedAt)
      || a.capturedAt <= 0 || a.capturedAt > now || now-a.capturedAt >= WIRED_ATTRIBUTION_TTL_MS) {
      endRecord(); return {ended:true};
    }
    const parsed: WiredAttribution = {consent:true,capturedAt:a.capturedAt,consentVersion:WIRED_ATTRIBUTION_CONSENT_VERSION};
    for (const k of Object.values(UTM)) if (a[k] !== undefined) {
      const value=cleanUtm(a[k]); if (!value || value!==a[k]) {endRecord();return {ended:true};} parsed[k]=value;
    }
    if (a.fbclid !== undefined) { const v=cleanClick(a.fbclid);if (!v){endRecord();return {ended:true};}parsed.fbclid=v; }
    if (!campaignKeys.some(k=>parsed[k])) {endRecord();return {ended:true};}
    if (a.fbc !== undefined) { const v=cleanFbc(a.fbc,parsed.fbclid);if(!v){endRecord();return {ended:true};}parsed.fbc=v; }
    if (a.fbp !== undefined) { const v=cleanFbp(a.fbp);if(!v){endRecord();return {ended:true};}parsed.fbp=v; }
    return {record:parsed};
  } catch { endRecord(); return {ended:true}; }
}
function actualCookie(name: "_fbc" | "_fbp"): string | undefined {
  try {
    const entries = document.cookie.split(";").map(p=>p.trim()).filter(p=>p.startsWith(name+"="));
    if (entries.length !== 1) return;
    return decodeURIComponent(entries[0].slice(name.length+1));
  } catch { return undefined; }
}
function save(record: WiredAttribution): WiredAttribution | undefined {
  try {
    if (!consentOK()) return;
    window.sessionStorage.setItem(WIRED_ATTRIBUTION_KEY, JSON.stringify(record));
    return record;
  } catch { clearData(); return undefined; }
}

/** Called on navigation or consent acceptance, only the current URL (no pre-consent landing cache). */
export function captureWiredAttribution(): WiredAttribution | undefined {
  if (!wiredAttributionQaEnabled()) return;
  clearLegacyOrigin();
  if (!consentOK()) return;
  const now = Date.now();
  const found = landing(window.location.search);
  const stored = readRecord(now);
  if (found.kind === "invalid") { endRecord(); return; }
  if (found.kind === "none" && stored.ended) { removeRecord(); return; }
  if (stored.ended) {
    const last = consumedLabels;
    if (last && now >= last.until) consumedLabels = undefined;
    // An explicit new source or campaign is a different journey. Ambiguous
    // signals (cookie changes, missing tags or a refresh) stay blocked.
    const next = found.campaign;
    if (!last || !next || now >= last.until || !(
      (last.source && next.utmSource && last.source !== next.utmSource) ||
      (last.campaign && next.utmCampaign && last.campaign !== next.utmCampaign)
    )) return;
    removeRecord();
  }
  let record = stored.record;
  if (found.kind === "campaign" && found.campaign && (!record || !sameCampaign(record,found.campaign))) {
    // Replace atomically, never merge values from different campaigns.
    record = {...found.campaign,consent:true,capturedAt:now,consentVersion:WIRED_ATTRIBUTION_CONSENT_VERSION};
  }
  if (!record) return; // Cookies alone cannot start an attribution journey.
  // A matching fbc is valid only with this journey's explicit fbclid. Never manufacture it.
  const fbc=cleanFbc(actualCookie("_fbc"),record.fbclid);
  const fbp=cleanFbp(actualCookie("_fbp"));
  const {fbc:oldFbc,fbp:oldFbp,...safe}=record;
  return save({...safe,...(fbc ? {fbc} : {}),...(fbp ? {fbp} : {})});
}
/** Expiry or revoked consent cleanup during idle/navigation, never starts a campaign. */
export function purgeWiredAttribution() {
  if (!wiredAttributionQaEnabled()) return;
  clearLegacyOrigin();
  if (!consentOK()) return;
  const now = Date.now();
  if (consumedLabels && now >= consumedLabels.until) consumedLabels = undefined;
  readRecord(now);
}
/** Existing request body adapter, including default/prod exact legacy origin. */
export function wiredOrderAttributionFields(origin: string): {origin:string;wiredAttribution?:WiredAttribution} {
  if (!wiredAttributionQaEnabled()) return {origin};
  const wiredAttribution = captureWiredAttribution();
  if (!wiredAttribution || !consentOK()) return {origin:"Web"};
  return {origin:wiredAttribution.utmSource || "Web",wiredAttribution};
}
export function consumeWiredAttribution() {
  if (!wiredAttributionQaEnabled()) return;
  clearLegacyOrigin();
  if (!consentOK()) return;
  const prior=readRecord(Date.now()).record;
  // A checkout on a clean URL is itself a clean navigation. There are no
  // current landing parameters that could be re-captured on reload.
  if (landing(window.location.search).kind === "none") { removeRecord(); return; }
  endRecord();
  if (prior) consumedLabels = {source:prior.utmSource,campaign:prior.utmCampaign,until:prior.capturedAt+WIRED_ATTRIBUTION_TTL_MS};
}
