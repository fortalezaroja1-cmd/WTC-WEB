"use client";

// El ID es público; ningún token ni credencial de Meta se almacena aquí.
export const META_PIXEL_ID = "1935627170946474";
export const META_CONSENT_KEY = "wt_meta_pixel_consent_v2";
export const META_CONSENT_ACCEPTED_EVENT = "wt-meta-consent-accepted";

type MetaParams = Record<string, string | number | string[] | undefined>;

type FbqFunction = ((...args: unknown[]) => void) & {
  callMethod?: (...args: unknown[]) => void;
  push: (...args: unknown[]) => void;
  queue: unknown[][];
  loaded: boolean;
  version: string;
};

declare global {
  interface Window {
    fbq?: FbqFunction;
    _fbq?: FbqFunction;
  }
}

export function hasMetaConsent(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(META_CONSENT_KEY) === "accepted";
  } catch {
    return false;
  }
}

/** Never initialize or reuse a live pixel from a preview or a local checkout. */
export function livePixelOrigin(): boolean {
  return typeof window !== "undefined" &&
    window.location.origin === "https://catalogo.wtgy.online" &&
    process.env.NEXT_PUBLIC_VERCEL_ENV !== "preview" &&
    process.env.NEXT_PUBLIC_WIRED_ATTRIBUTION_QA !== "isolated-local";
}

export function initializeMetaPixel(): boolean {
  if (!livePixelOrigin() || !hasMetaConsent()) return false;
  if (typeof window.fbq === "function") return true;

  const fbq = function (...args: unknown[]) {
    if (fbq.callMethod) fbq.callMethod(...args);
    else fbq.queue.push(args);
  } as FbqFunction;

  fbq.push = fbq;
  fbq.loaded = true;
  fbq.version = "2.0";
  fbq.queue = [];
  window.fbq = fbq;
  window._fbq = fbq;

  const script = document.createElement("script");
  script.async = true;
  script.src = "https://connect.facebook.net/en_US/fbevents.js";
  document.head.appendChild(script);

  fbq("set","autoConfig",false,META_PIXEL_ID);
  fbq("init", META_PIXEL_ID);
  return true;
}

// Solo transmite eventos después de la aceptación de cookies de publicidad.
export function trackMetaEvent(event: string, params: MetaParams = {}, eventID?:string): boolean {
  try {
  if (!initializeMetaPixel()) return false;
  const clean = Object.fromEntries(
    Object.entries(params).filter(([, value]) => value !== undefined),
  );
  if(eventID)window.fbq?.("track",event,clean,{eventID});
  else window.fbq?.("track", event, clean);
  return true;
  } catch {return false}
}

type PaymentStatusView = {
  paymentStatus: string; total: number;
  depositPaid?: boolean; review?: boolean; cancelled?: boolean; waiting?: boolean;
};

/** Shape a signal from the checkout status readback. This is not evidence of payment. */
export function paidOrderSignal(orderId: string, body: PaymentStatusView) {
  if (typeof orderId !== "string" || !/^[A-Za-z0-9_-]{1,128}$/.test(orderId) ||
      !body || body.paymentStatus !== "APPROVED" || body.depositPaid !== false ||
      body.review !== false || body.cancelled !== false || body.waiting !== false ||
      !Number.isSafeInteger(body.total) || body.total <= 0) return;
  return { event: "Purchase", params: {currency: "COP", value: body.total}, eventID: "wired-" + orderId };
}

export function reportPaidOrder(orderId: string, body: PaymentStatusView) {
  if (!livePixelOrigin() || !hasMetaConsent()) return;
  const signal = paidOrderSignal(orderId, body);
  if (!signal) return;
  const key = "wt_paid_pixel_" + orderId;
  try {
    if (window.localStorage.getItem(key)) return;
    if (trackMetaEvent(signal.event, signal.params, signal.eventID)) window.localStorage.setItem(key, "1");
  } catch { /* Storage may be blocked. Never bypass the consent check. */ }
}

type ReceiptRef = {orderId: string; requestId: string};

/** A consent change may occur long after payment, cancellation or a refund. */
export async function recheckPaidOrder(ref: ReceiptRef, current: () => boolean) {
  if (!livePixelOrigin() || !hasMetaConsent() || !current()) return;
  const {orderId,requestId} = ref;
  if (typeof orderId !== "string" || !/^[A-Za-z0-9_-]{1,128}$/.test(orderId) ||
      typeof requestId !== "string" || requestId.length < 20 || requestId.length > 100) return;
  try {
    if (window.localStorage.getItem("wt_paid_pixel_" + orderId)) return;
    const params = new URLSearchParams({ orderId, requestId });
    const res = await fetch("/api/checkout-payment?" + params, {
      cache:"no-store", mode:"same-origin", redirect:"error", signal:AbortSignal.timeout(10000)
    });
    if (!res.ok || !current()) return;
    const body = await res.json();
    if (current()) reportPaidOrder(orderId, body);
  } catch { /* Do not reuse a stale payment when the status check fails. */ }
}
