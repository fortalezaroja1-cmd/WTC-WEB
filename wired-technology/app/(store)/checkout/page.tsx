"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle, ArrowLeft, CheckCircle2, Wallet, Loader2,
  LockKeyhole, MessageCircle, Minus, PackageCheck, Plus,
  ShoppingCart, Store, Trash2, Truck,
} from "lucide-react";
import { useCart } from "@/components/store/CartProvider";

import { formatCOP, getPublicPrice, waLink } from "@/lib/utils";
import { trackMetaEvent } from "@/lib/meta-events";

const INPUT = "min-h-12 w-full min-w-0 scroll-mt-32 rounded-xl border border-hair aria-invalid:border-red-600 bg-white px-3 py-2.5 text-base text-ink outline-none transition focus:border-copper focus:ring-2 focus:ring-copper/20";

type FormState = {
  name: string; phone: string; city: string; barrio: string;

  address: string; reference: string; notes: string; fulfillment: "DELIVERY" | "PICKUP";
  needsInvoice: boolean; invoiceName: string; invoiceDocument: string; invoiceEmail: string;
};
type ResultState = {
  paid?: boolean; cartKey?: string;
  orderNumber: string; orderId: string; requestId: string; subtotal: number;
  shipping: number; total: number; paymentReady: boolean; customer: FormState;
  orderedItems: { name: string; qty: number }[];
};
const EMPTY_FORM: FormState = {
  name: "", phone: "", city: "", barrio: "", address: "",
  reference: "", notes: "", fulfillment: "DELIVERY", needsInvoice: false,
  invoiceName: "", invoiceDocument: "", invoiceEmail: "",
};

export default function CheckoutPage() {
  const { items, updateQty, removeItem, clearCart, whatsapp } = useCart();
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [requestId, setRequestId] = useState("");
  const [origin, setOrigin] = useState("Web");

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<ResultState | null>(null);
  const [checking, setChecking] = useState(true);
  const [attempted, setAttempted] = useState(false);
  const checkoutTracked = useRef(false);
  const subtotal = items.reduce((sum, item) => sum + getPublicPrice(item.price) * item.qty, 0);
  const itemCount = items.reduce((sum, item) => sum + item.qty, 0);

  useEffect(() => {
    let active = true;
    try {
      const saved = JSON.parse(localStorage.getItem("wt_checkout_draft") || "null");
      if (saved?.form) {
        const restored = { ...EMPTY_FORM };
        for (const key of Object.keys(EMPTY_FORM) as (keyof FormState)[]) {
          if (typeof saved.form[key] === typeof EMPTY_FORM[key]) Object.assign(restored, { [key]: saved.form[key] });
        }
        setForm(restored);
      }
      const savedResult = JSON.parse(localStorage.getItem("wt_checkout_result") || "null");
      const cart = JSON.parse(localStorage.getItem("wt_cart") || "[]");
      const changed = savedResult && cart.length && (savedResult.cartKey
        ? savedResult.cartKey !== cartSignature(cart)
        : JSON.stringify(savedResult.orderedItems) !== JSON.stringify(cart.map((item: {name:string; qty:number}) => ({ name:item.name, qty:item.qty }))));
      if (changed && !new URLSearchParams(location.search).has("payment")) {
        localStorage.removeItem("wt_checkout_result");
        localStorage.removeItem("wt_checkout_request_id");
        setChecking(false);
      } else if (savedResult?.orderId && savedResult?.requestId) {
        const query = new URLSearchParams({ orderId: savedResult.orderId, requestId: savedResult.requestId });
        fetch(`/api/checkout-payment?${query.toString()}`, { cache: "no-store", signal: AbortSignal.timeout?.(12000) })
          .then(async response => ({ ok: response.ok, status: response.status, body: await response.json() }))
          .then(({ ok, status, body }) => {
            if (!active) return;
            if (!ok && status !== 404) throw new Error();
            if (!ok || ["REJECTED", "REFUNDED"].includes(body.paymentStatus)) {
              localStorage.removeItem("wt_checkout_result");
              localStorage.removeItem("wt_checkout_request_id");
              const next = crypto.randomUUID();
              localStorage.setItem("wt_checkout_request_id", next);
              setRequestId(next);
              setResult(null);
              return;
            }
            setResult({ ...savedResult, paid: body.paymentStatus === "APPROVED",
              paymentReady: body.paymentReady === true, shipping: Number(body.shipping ?? savedResult.shipping),
              total: Number(body.total ?? savedResult.total) });
          })
          .catch(() => {
            if (active) {
              setResult({ ...savedResult, paymentReady: false });
              setError("No pudimos consultar el estado del pedido. Recarga la página antes de volver a pagar.");
            }
          }).finally(() => { if (active) setChecking(false); });
      } else setChecking(false);
      const existing = localStorage.getItem("wt_checkout_request_id");
      const next = existing || crypto.randomUUID();
      localStorage.setItem("wt_checkout_request_id", next);
      setRequestId(next);
      setOrigin(localStorage.getItem("wt_order_origin") || "Web");
    } catch { setChecking(false); setRequestId(`${Date.now()}-${Math.random().toString(36).slice(2)}`); }
    return () => { active = false; };
  }, []);

  useEffect(() => {
    try { localStorage.setItem("wt_checkout_draft", JSON.stringify({ form })); } catch {}
  }, [form]);

  useEffect(() => {
    if (checking || result || !items.length || checkoutTracked.current) return;
    if (trackMetaEvent("InitiateCheckout", {
      content_ids: items.map(item => item.sku), content_type: "product",
      num_items: itemCount, value: subtotal, currency: "COP",
    })) checkoutTracked.current = true;
  }, [items, itemCount, subtotal, checking, result]);

  const delivery = form.fulfillment === "DELIVERY";
  const belowMinimum = !delivery && subtotal < 5000;
  const errors = validate(form);
  const issues: typeof errors = attempted ? errors : {};
  const openPayment = async (orderId: string, orderRequestId: string) => {
    const response = await fetch("/api/checkout-payment", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId, requestId: orderRequestId }),
    });
    const payment = await response.json();
    if (!response.ok) throw new Error(payment.error || "No pudimos abrir el pago.");
    if (!/^https:\/\//.test(payment.collectUrl || "")) throw new Error("El enlace de pago no es válido.");
    window.location.assign(payment.collectUrl);
  };

  const submit = async () => {
    if (busy || belowMinimum) return;
    if (!items.length) return setError("Agrega al menos un producto.");
    setAttempted(true);
    const first = Object.keys(errors)[0];
    if (first) {
      setError("");
      document.getElementById(first)?.focus();
      return;
    }
    if (!requestId) return setError("Espera un momento y vuelve a intentarlo.");
    setBusy(true); setError("");
    try {
      const response = await fetch("/api/orders", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          requestId, origin, fulfillment: form.fulfillment, paymentChoice: "IION", quickCheckout: true,
          customer: {
            name: form.name.trim(), phone: form.phone, notes: form.notes, needsInvoice: form.needsInvoice,
            ...(delivery && { city: form.city, address: form.address, barrio: form.barrio, reference: form.reference }),
            ...(form.needsInvoice && { invoiceName: form.invoiceName, invoiceDocument: form.invoiceDocument, invoiceEmail: form.invoiceEmail }),
          },
          items: items.map(item => ({ productId: item.productId, variantId: item.variantId, qty: item.qty })),
        }),
      });
      const order = await response.json();
      if (!response.ok) throw new Error(order.error || "No pudimos registrar el pedido.");
      const nextResult: ResultState = {
        orderNumber: order.orderNumber, orderId: order.orderId, requestId,
        cartKey: cartSignature(items),
        subtotal: Number(order.subtotal || subtotal), shipping: Number(order.shipping || 0),
        total: Number(order.total || subtotal), paymentReady: order.paymentReady === true,
        customer: form, orderedItems: items.map(item => ({ name: item.name, qty: item.qty })),
      };
      setResult(nextResult);
      try {
        localStorage.setItem("wt_checkout_result", JSON.stringify(nextResult));
        localStorage.removeItem("wt_checkout_draft");
      } catch {}
      trackMetaEvent("Lead", { content_ids: items.map(item => item.sku), content_type: "product", value: subtotal, currency: "COP" });
      if (nextResult.paymentReady) await openPayment(nextResult.orderId, nextResult.requestId);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "No pudimos completar el pedido.");
    } finally { setBusy(false); }
  };

  const update = <K extends keyof FormState>(field: K, value: FormState[K]) => {
    setError("");
    setForm(current => ({ ...current, [field]: value }));
  };
  if (checking) return <div role="status" className="p-10 text-center">Consultando tu pedido…</div>;
  if (!items.length && !result) return <EmptyCart />;
  if (result) return <CheckoutResult result={result} whatsapp={whatsapp} busy={busy} error={error}
    onPay={async () => { setBusy(true); setError(""); try { await openPayment(result.orderId, result.requestId); } catch (payError) { setError(payError instanceof Error ? payError.message : "No pudimos abrir el pago."); } finally { setBusy(false); } }}
    onNewOrder={() => { localStorage.removeItem("wt_checkout_result"); localStorage.removeItem("wt_checkout_request_id"); const fresh = crypto.randomUUID(); localStorage.setItem("wt_checkout_request_id", fresh); setRequestId(fresh); setAttempted(false); setError(""); if (!result.cartKey || result.cartKey === cartSignature(items)) clearCart(); setResult(null); }} />;

  return (
    <div className="mx-auto max-w-[1040px] px-4 pb-24 pt-4 sm:px-6">
      <div className="mb-2 flex items-center justify-between gap-3">
        <Link href="/productos" className="inline-flex min-h-11 items-center gap-2 text-sm font-bold text-copper"><ArrowLeft size={17} /> Seguir comprando</Link>
        <a href={waLink(whatsapp, "Hola Wired Technology, necesito ayuda para pagar mi pedido.")} target="_blank" rel="noopener noreferrer" className="text-sm font-semibold text-green underline underline-offset-4">¿Necesitas ayuda?</a>
      </div>
      <h1 className="mb-5 font-display text-2xl font-bold text-graphite sm:text-3xl">Finaliza tu compra</h1>
      <form noValidate onSubmit={event => { event.preventDefault(); void submit(); }} className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_350px]">
        <fieldset disabled={busy} className="min-w-0 rounded-2xl border border-hair bg-white p-4 sm:p-6">
          <h2 className="mb-3 text-lg font-bold">Entrega</h2>
          <div className="grid grid-cols-2 gap-2">
            <Choice active={delivery} onClick={() => update("fulfillment", "DELIVERY")} icon={<Truck size={19} />} title="A domicilio" />
            <Choice active={!delivery} onClick={() => update("fulfillment", "PICKUP")} icon={<Store size={19} />} title="Recoger en tienda" />
          </div>
          <p className="mt-2 text-sm text-muted">{delivery ? "Recibe el total con envío y el enlace de pago por WhatsApp." : "Sin flete. Si hay disponibilidad, pasarás a iion pay."}</p>
          <h2 className="mb-3 mt-5 text-lg font-bold">Tus datos</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Nombre completo" error={issues.name}><input id="name" aria-invalid={!!issues.name} required autoComplete="name" className={INPUT} value={form.name} onChange={event => update("name", event.target.value)} /></Field>
            <Field label="WhatsApp" error={issues.phone}><input id="phone" aria-invalid={!!issues.phone} required type="tel" inputMode="numeric" autoComplete="tel" maxLength={22} placeholder="300 123 4567" className={INPUT} value={form.phone} onChange={event => update("phone", event.target.value)} /></Field>
            {delivery && <>
            <Field label="Ciudad" error={issues.city}><input id="city" aria-invalid={!!issues.city} required autoComplete="address-level2" className={INPUT} value={form.city} onChange={event => update("city", event.target.value)} /></Field>
              <Field label="Barrio o vereda" error={issues.barrio}><input id="barrio" aria-invalid={!!issues.barrio} required autoComplete="address-level3" className={INPUT} value={form.barrio} onChange={event => update("barrio", event.target.value)} /></Field>
              <div className="sm:col-span-2"><Field label="Dirección" error={issues.address}><input id="address" aria-invalid={!!issues.address} required autoComplete="street-address" placeholder="Calle, número, apartamento o local" className={INPUT} value={form.address} onChange={event => update("address", event.target.value)} /></Field></div>
            </>}
          </div>
          <details className="mt-4 border-t border-hair">
            <summary className="cursor-pointer py-3 text-sm font-semibold text-copper">Añadir una nota</summary>
            {delivery && <div className="sm:col-span-2"><Field label="Referencia (opcional)"><input className={INPUT} value={form.reference} onChange={event => update("reference", event.target.value)} placeholder="Portería, local o indicación" /></Field></div>}
            <div className="sm:col-span-2"><Field label="Nota (opcional)"><textarea rows={2} className={INPUT} value={form.notes} onChange={event => update("notes", event.target.value)} /></Field></div>
          </details>
          <label className="flex min-h-11 items-center gap-2 text-sm font-semibold">
            <input type="checkbox" className="h-5 w-5 accent-copper" checked={form.needsInvoice} onChange={e => { update("needsInvoice", e.target.checked); if (e.target.checked && !form.invoiceName) update("invoiceName", form.name); }} />
            Necesito factura electrónica
          </label>
          {form.needsInvoice && <div className="grid gap-3 sm:grid-cols-2">

            <div className="sm:col-span-2"><Field label="Nombre o razón social" error={issues.invoiceName}><input id="invoiceName" aria-invalid={!!issues.invoiceName} required autoComplete="organization" className={INPUT} value={form.invoiceName} onChange={event => update("invoiceName", event.target.value)} /></Field></div>
            <Field label="Documento o NIT" error={issues.invoiceDocument}><input id="invoiceDocument" aria-invalid={!!issues.invoiceDocument} required inputMode="numeric" className={INPUT} value={form.invoiceDocument} onChange={event => update("invoiceDocument", event.target.value)} placeholder="Incluye dígito de verificación si aplica" /></Field>
            <Field label="Correo para la factura" error={issues.invoiceEmail}><input id="invoiceEmail" aria-invalid={!!issues.invoiceEmail} required type="email" inputMode="email" autoComplete="email" className={INPUT} value={form.invoiceEmail} onChange={event => update("invoiceEmail", event.target.value)} /></Field>
          </div>}
        </fieldset>
        <fieldset disabled={busy} className="rounded-2xl border border-hair bg-white min-w-0 p-4 shadow-sm lg:sticky lg:top-24">
          <h2 className="text-lg font-bold">Tu pedido</h2>
          <details className="my-3 border-b border-hair pb-3 text-sm">
            <summary className="cursor-pointer font-bold text-graphite">Ver o editar {itemCount} {itemCount === 1 ? "producto" : "productos"}</summary>
            <div className="mt-3 divide-y divide-hair">
              {items.map((item, index) => <article key={`${item.productId}:${item.variantId || ""}`} className="flex items-center gap-1 py-3">
                <div className="min-w-0 flex-1"><p className="break-words text-sm font-bold">{item.name}</p><p className="text-xs text-muted">{formatCOP(getPublicPrice(item.price))} c/u · IVA incluido</p></div>
                <button type="button" aria-label={`Quitar una unidad de ${item.name}`} onClick={() => updateQty(index, -1)} className="flex h-10 w-9 items-center justify-center rounded-lg border border-hair"><Minus size={16} /></button>
                <strong className="w-5 text-center">{item.qty}</strong>
                <button type="button" aria-label={`Agregar una unidad de ${item.name}`} onClick={() => updateQty(index, 1)} className="flex h-10 w-9 items-center justify-center rounded-lg border border-hair"><Plus size={16} /></button>
                <button type="button" aria-label={`Eliminar ${item.name}`} onClick={() => removeItem(index)} className="flex h-10 w-9 items-center justify-center text-alert"><Trash2 size={17} /></button>
              </article>)}
            </div>

          </details>
          <div className="flex justify-between gap-2 text-sm"><span>Envío</span><span>{delivery ? "Por cotizar" : "Gratis"}</span></div>
          <div className="mt-3 flex items-center justify-between gap-2 font-bold"><span>{delivery ? "Subtotal" : "Total"}</span><strong className="text-xl">{formatCOP(subtotal)}</strong></div>
          <p className="mt-1 text-xs text-muted">IVA incluido{delivery ? " · Falta sumar el envío" : ""}</p>
          {error && <p className="mt-3 flex gap-2 text-sm text-alert" role="alert"><AlertCircle size={18} className="shrink-0" />{error}</p>}
          {belowMinimum && <p role="alert" className="mt-3 text-sm text-alert">El pago mínimo es $5.000. <Link href="/productos" className="underline">Agregar productos</Link></p>}
          <button type="submit" disabled={busy || !items.length || belowMinimum} className="mt-5 inline-flex min-h-14 w-full items-center justify-center gap-2 rounded-xl bg-copper px-5 font-bold text-white shadow-md transition hover:bg-copper-bright disabled:opacity-60">
            {busy ? <><Loader2 className="animate-spin" size={19} /> Procesando…</> : delivery ? "Solicitar total por WhatsApp" : `Ir a pagar ${formatCOP(subtotal)}`}
          </button>
          <p className="mt-3 flex items-center justify-center gap-1 text-xs text-muted"><LockKeyhole size={14} /> {delivery ? "Sin cobro en este paso" : "PSE · Nequi · Bancolombia"}</p>
        </fieldset>
      </form>
    </div>
  );
}

function cartSignature(items: {productId: string; variantId?: string | null; qty: number}[]) {
  return JSON.stringify(items.map(item => [item.productId, item.variantId || "", item.qty]));
}

function validate(form: FormState) {
  const errors: Partial<Record<keyof FormState, string>> = {};
  const email = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (form.name.trim().length < 2) errors.name = "Escribe tu nombre completo.";
  if (!/^(57)?3\d{9}$/.test(form.phone.replace(/\D/g, ""))) errors.phone = "Usa un celular de 10 dígitos que empiece por 3.";
  if (form.fulfillment === "DELIVERY") {
    if (form.city.trim().length < 2) errors.city = "Indica tu ciudad o municipio.";
    if (form.barrio.trim().length < 2) errors.barrio = "Escribe tu barrio o vereda.";
    if (form.address.trim().length < 4) errors.address = "Completa la dirección de entrega.";
  }
  if (form.needsInvoice) {
    if (form.invoiceName.trim().length < 2) errors.invoiceName = "Escribe el nombre o razón social.";
    if (form.invoiceDocument.replace(/\D/g, "").length < 5) errors.invoiceDocument = "Escribe el documento o NIT.";
    if (!email.test(form.invoiceEmail.trim())) errors.invoiceEmail = "Revisa el correo de facturación.";
  }
  return errors;
}

function Choice({ active, onClick, icon, title }: { active: boolean; onClick: () => void; icon: React.ReactNode; title: string }) {
  return <button type="button" aria-pressed={active} onClick={onClick} className={`flex min-h-12 items-center justify-center gap-2 rounded-xl border-2 px-1 text-sm font-bold ${active ? "border-copper bg-orange-50 text-graphite" : "border-hair bg-white text-muted"}`}>{icon}{title}</button>;
}
function Field({ label, children, error }: { label: string; children: React.ReactNode; error?: string }) {
  return <label className="block min-w-0 text-sm font-semibold text-slate-dark">{label}<span className="mt-1 block">{children}</span>{error && <span role="alert" className="mt-1 block text-xs text-red-700">{error}</span>}</label>;
}
function CheckoutResult({ result, whatsapp, onPay, busy, error, onNewOrder }: { result: ResultState; whatsapp: string; onPay: () => void; busy: boolean; error: string; onNewOrder: () => void }) {
  const priced = result.paid || result.paymentReady;
  const message = [`Hola Wired Technology, registré el pedido ${result.orderNumber}.`, `Cliente: ${result.customer.name}`, `Productos: ${result.orderedItems.map(item => `${item.qty}x ${item.name}`).join(", ")}.`, result.customer.fulfillment === "DELIVERY" ? "Entrega a domicilio." : "Entrega: recoger en tienda.", priced ? `Total: ${formatCOP(result.total)}.` : `Productos: ${formatCOP(result.subtotal)}.`].join("\n");
  return <div className="mx-auto max-w-[680px] px-4 py-10 sm:py-16"><section className="rounded-3xl border border-hair bg-white p-5 text-center shadow-lg sm:p-9">
    {result.paid ? <CheckCircle2 className="mx-auto text-green" size={54} /> : <PackageCheck className="mx-auto text-copper" size={54} />}
    <h1 className="mt-4 font-display text-3xl font-bold">{result.paid ? "Pago aprobado" : result.paymentReady ? "Pedido listo para pagar" : "Pedido registrado"}</h1><p className="mt-2 font-mono text-sm font-bold text-muted">{result.orderNumber}</p>
    <p className="mt-3 text-sm text-muted">{result.paid ? "Recibimos tu pago. Guarda el número de pedido." : result.paymentReady ? "Completa el pago en iion pay." : error ? "Consulta el estado con un asesor." : result.customer.fulfillment === "PICKUP" ? "Te avisaremos por WhatsApp cuando confirmemos la disponibilidad." : "Te enviaremos por WhatsApp el total con envío y el enlace de pago."}</p>
    <div className="mt-6 rounded-xl bg-paper p-4 text-left text-sm"><div className="flex justify-between"><span>Productos</span><strong>{formatCOP(result.subtotal)}</strong></div><div className="mt-2 flex justify-between"><span>Envío</span><strong>{result.customer.fulfillment === "PICKUP" ? "$ 0" : priced ? formatCOP(result.shipping) : "Por calcular"}</strong></div>{priced && <div className="mt-3 flex justify-between border-t border-hair pt-3 text-base"><span>Total</span><strong>{formatCOP(result.total)}</strong></div>}</div>
    {!result.paid && result.paymentReady && <button type="button" onClick={onPay} disabled={busy} className="mt-5 flex min-h-14 w-full items-center justify-center gap-2 rounded-xl bg-copper px-4 font-bold text-white disabled:opacity-60">{busy ? <Loader2 className="animate-spin" size={19} /> : <Wallet size={19} />} Ir a Iion Pay</button>}
    {error && <p role="alert" className="mt-3 rounded-lg bg-red-50 p-3 text-sm font-semibold text-alert">{error}</p>}
    <a href={waLink(whatsapp, message)} target="_blank" rel="noopener noreferrer" className="mt-3 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-green px-4 font-bold text-green"><MessageCircle size={18} /> Hablar con un asesor</a>
    <button type="button" onClick={onNewOrder} className="mt-3 min-h-12 w-full text-sm font-semibold text-muted underline underline-offset-4">Hacer otro pedido</button>
  </section></div>;
}
function EmptyCart() {
  return <div className="mx-auto max-w-[600px] px-5 py-16 text-center"><ShoppingCart size={48} className="mx-auto text-copper" /><h1 className="mt-4 font-display text-2xl font-bold text-graphite">Tu carrito está vacío</h1><p className="mt-2 text-muted">Selecciona tus productos para iniciar el pago.</p><Link href="/productos" className="mt-6 inline-flex min-h-14 items-center justify-center rounded-xl bg-copper px-6 font-bold text-white">Explorar productos</Link></div>;
}
