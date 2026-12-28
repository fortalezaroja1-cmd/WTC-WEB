"use client";
import {useGateway} from "@/components/store/Gateway";

import {DeliveryAfterPayment} from "@/components/store/DeliveryAfterPayment";
import {PriceLines} from "@/components/store/PriceLines";
import {KitLines} from "@/components/store/KitLines";

import {AndesColors,RollLines,useRollCart} from "@/components/store/RollCart";
import {rolls} from "@/lib/rolls";
import {useRouter,useSearchParams} from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import {freight,shippingTowns} from "@/lib/shipping-zones";
import { checkoutTerms } from "@/lib/checkout-terms";
import { UserRound, Building2, Banknote, Landmark, CreditCard, ReceiptText } from "lucide-react";
import Link from "next/link";
import {
  AlertCircle, ArrowLeft, CheckCircle2, Wallet, Loader2,
  LockKeyhole, MessageCircle, Minus, PackageCheck, Plus,
  ShoppingCart, Store, Trash2, Truck,
} from "lucide-react";
import { useCart } from "@/components/store/CartProvider";

import { MIN_PRODUCTS, minimumMessage, missingMinimum, getDiscountPricing, orderSavings, formatCOP, getPublicPrice, waLink } from "@/lib/utils";
import { trackMetaEvent, reportPaidOrder, recheckPaidOrder, META_CONSENT_ACCEPTED_EVENT } from "@/lib/meta-events";
import { wiredOrderAttributionFields, wiredAttributionQaEnabled, consumeWiredAttribution } from "@/lib/wired-attribution";

const INPUT = "min-h-12 w-full min-w-0 scroll-mt-32 rounded-xl border border-hair aria-invalid:border-red-600 bg-white px-3 py-2.5 text-base text-ink outline-none transition focus:border-copper focus:ring-2 focus:ring-copper/20";

type FormState = {
  rural:boolean; office:boolean; other:boolean; recipient:string; mobile:string; method:"PAY_LATER"|"WHATSAPP"|"IION";
  name: string; phone: string; city: string; barrio: string;

  address: string; reference: string; notes: string; fulfillment: "DELIVERY" | "PICKUP";
  needsInvoice: boolean; invoiceName: string; invoiceDocument: string; invoiceEmail: string;
};
type ResultState = {
  deposit?:number; fee?:number; depositPaid?:boolean; review?:boolean; shippingQuoted?:boolean;
  gateway?:string;waiting?:boolean;paid?: boolean; cartKey?: string;
  orderNumber: string; orderId: string; requestId: string; subtotal: number;
  shipping: number; total: number; paymentReady: boolean; customer: FormState;
  rewardLabel?:string; deliveryPending?:boolean; deliveryCity?:string; priceInfo?:{catalog?:number;discount?:number;rate?:number;target?:string;gift?:string};
  orderedItems: { name: string; qty: number }[];
};
const EMPTY_FORM: FormState = {
  rural:false, office:false, other:false, recipient:"", mobile:"", method:"IION",
  name: "", phone: "", city: "", barrio: "", address: "",
  reference: "", notes: "", fulfillment: "DELIVERY", needsInvoice: false,
  invoiceName: "", invoiceDocument: "", invoiceEmail: "",
};

export default function CheckoutPage(){
  return <Suspense fallback={<p className="p-8">Preparando tu pedido…</p>}><CheckoutMode/></Suspense>;
}

function CheckoutMode(){
  const query=useSearchParams().get("consulta");
  const router=useRouter();
  const roll=rolls.find(r=>r.mode===(query==="9-hilos"?"andes":query));
  useEffect(()=>{if(roll)router.replace("/productos/"+roll.slug)},[roll,router]);
  if(roll)return <Link href={"/productos/"+roll.slug}>{roll.name}</Link>;
  return <OrderCheckout/>;
}

function OrderCheckout() {
  const gateway=useGateway();
  const {count:rollCount,nineCount}=useRollCart();
  const { gameProof,benefit,panel,giftChoices,items, updateQty, removeItem, clearCart, whatsapp, recommendations } = useCart();
  const [remember,setRemember]=useState(false);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [requestId, setRequestId] = useState("");
  const [origin, setOrigin] = useState("Web");

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<ResultState | null>(null);
  const [checking, setChecking] = useState(true);
  const [attempted, setAttempted] = useState(false);
  const checkoutTracked = useRef(false);
  const verifiedPayment=useRef<Pick<ResultState, "orderId" | "requestId"> | null>(null);
  useEffect(()=>{
    let active=true;
    let generation=0;
    const retry=()=>{
      const receipt=verifiedPayment.current;
      const started=++generation;
      if (receipt) void recheckPaidOrder(receipt, () =>
        active && started===generation && verifiedPayment.current===receipt);
    };
    window.addEventListener(META_CONSENT_ACCEPTED_EVENT,retry);
    return ()=>{active=false;window.removeEventListener(META_CONSENT_ACCEPTED_EVENT,retry)};
  },[]);
  const savings = orderSavings(items)+benefit.discount;
  const subtotal = benefit.net;
  const itemCount = items.reduce((sum, item) => sum + item.qty, 0);

  useEffect(() => {
    let active = true;
    try {
      const saved = JSON.parse(sessionStorage.getItem("wt_checkout_draft") || localStorage.getItem("wt_checkout_draft") || "null");
      localStorage.removeItem("wt_checkout_draft");
      const contact=JSON.parse(localStorage.getItem("wt_saved_contact")||"null");
      if(contact){
        setRemember(true);
        const restored={...EMPTY_FORM};
        for(const key of ["name","phone","address","barrio","city"] as const) if(typeof contact[key]==="string") restored[key]=contact[key];
        setForm(restored);
      }
      if (saved?.form) {
        const restored = { ...EMPTY_FORM };
        for (const key of Object.keys(EMPTY_FORM) as (keyof FormState)[]) {
          if (typeof saved.form[key] === typeof EMPTY_FORM[key]) Object.assign(restored, { [key]: saved.form[key] });
        }
        if(!["IION","WHATSAPP","PAY_LATER"].includes(restored.method))restored.method="IION";
        setForm(restored);
      }
      const selectedCity=sessionStorage.getItem("wt_freight_city");
      if(selectedCity)setForm(f=>({...f,city:selectedCity}));
      const savedResult = JSON.parse(localStorage.getItem("wt_checkout_result") || "null");
      const cart = JSON.parse(localStorage.getItem("wt_cart") || "[]");
      const changed = savedResult && cart.length && (savedResult.cartKey
        ? savedResult.cartKey !== cartSignature(cart)
        : JSON.stringify(savedResult.orderedItems) !== JSON.stringify(cart.map((item: {name:string; qty:number}) => ({ name:item.name, qty:item.qty }))));
      if (changed && !savedResult.deliveryPending && !new URLSearchParams(location.search).has("payment")) {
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
            verifiedPayment.current={orderId:savedResult.orderId,requestId:savedResult.requestId};
            reportPaidOrder(savedResult.orderId,body);
            setResult({ ...savedResult,gateway:body.gateway,waiting:body.waiting, deliveryPending:body.deliveryPending,deliveryCity:body.deliveryCity,priceInfo:body.priceInfo||savedResult.priceInfo,depositPaid:body.depositPaid, review:body.review, shippingQuoted:body.shippingQuoted, fee:body.fee, deposit:body.deposit, paid: body.paymentStatus === "APPROVED",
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
      setOrigin(wiredAttributionQaEnabled() ? "Web" : localStorage.getItem("wt_order_origin") || "Web");
    } catch { setChecking(false); setRequestId(`${Date.now()}-${Math.random().toString(36).slice(2)}`); }
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if(checking||result)return;
    try { sessionStorage.setItem("wt_checkout_draft", JSON.stringify({ form: {...form,invoiceDocument:"",notes:"",recipient:"",mobile:"",other:false} })); } catch {}
  }, [form,checking,result]);

  useEffect(() => {
    if (checking || result || !items.length || checkoutTracked.current) return;
    const send=()=>{if (!checkoutTracked.current&&trackMetaEvent("InitiateCheckout", {
      content_ids: items.map(item => item.sku), content_type: "product",
      num_items: itemCount, value: subtotal, currency: "COP",
    })) checkoutTracked.current = true;};
    send();
    window.addEventListener(META_CONSENT_ACCEPTED_EVENT,send);
    return ()=>window.removeEventListener(META_CONSENT_ACCEPTED_EVENT,send);
  }, [items, itemCount, subtotal, checking, result]);

  const delivery = form.fulfillment === "DELIVERY";
  const office = delivery && form.office;
  const method = office ? "PAY_LATER" : form.method;
  const deliveryQuote=(f:FormState)=>freight({pickup:f.fulfillment==="PICKUP",office:f.office,city:f.city,address:f.method==="IION"&&!f.rural?"":f.address,barrio:f.method==="IION"&&!f.rural?"":f.barrio,rural:f.rural},items.map(p=>({...p,total:getPublicPrice(p.price,p.sku)*p.qty})),subtotal);
  const freightCost=deliveryQuote(form);
  const {fee, deposit, total, balance} = checkoutTerms(subtotal, office, method === "PAY_LATER", !delivery,freightCost.amount);
  const previewTotal=total+freightCost.estimate-freightCost.amount;
  const instant=office||freightCost.quoted;
  const fast=delivery&&!office&&method==="IION"&&!form.rural&&freightCost.quoted;
  const onlineDetail=gateway==="Mercado Pago"?(instant?"Elige tu medio en Mercado Pago. Sin recargo.":"Elige tu municipio para calcular el envío."):instant?"Paga ahora por PSE, Nequi o Bancolombia. Sin recargo.":"PSE, Nequi o Bancolombia. Elige el municipio para calcular el envío.";
  const belowMinimum = subtotal < MIN_PRODUCTS || (office ? balance < 0 : !delivery && method === "IION" && subtotal < 5000);
  const waitForCity=delivery&&!office&&method==="IION"&&!form.rural&&form.city.trim().length<2;
  const errors = validate(form,fast||waitForCity);
  const issues: typeof errors = attempted ? errors : {};
  const openPayment = async (orderId: string, orderRequestId: string, expectedTotal:number) => {
    const response = await fetch("/api/checkout-payment", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId, requestId: orderRequestId, expectedTotal }),
    });
    const payment = await response.json();
    if (!response.ok) throw new Error(payment.error || "No pudimos abrir el pago.");
    if (!/^https:\/\//.test(payment.collectUrl || "")) throw new Error("El enlace de pago no es válido.");
    window.location.assign(payment.collectUrl);
  };

  useEffect(()=>{
    if(!result||busy||result.paid||result.review||result.depositPaid||(!result.deposit&&result.customer.method!=="IION"))return;
    let active=true;
    const refresh=async()=>{
      if(document.hidden)return;
      try{
        const params=new URLSearchParams({orderId:result.orderId,requestId:result.requestId});
        const res=await fetch("/api/checkout-payment?"+params,{cache:"no-store",signal:AbortSignal.timeout(10000)});
        if(!res.ok||!active)return;
        const info=await res.json();
        if(!active||!(info.waiting!==result.waiting||(info.paymentReady&&!result.paymentReady)||info.paymentStatus==="APPROVED"||info.depositPaid||info.review))return;
        verifiedPayment.current={orderId:result.orderId,requestId:result.requestId};
        reportPaidOrder(result.orderId,info);
        setResult({...result,gateway:info.gateway,waiting:info.waiting,deliveryPending:info.deliveryPending,deliveryCity:info.deliveryCity,paid:info.paymentStatus==="APPROVED",depositPaid:info.depositPaid,review:info.review,paymentReady:info.paymentReady===true,shippingQuoted:info.shippingQuoted,shipping:Number(info.shipping??result.shipping),total:Number(info.total??result.total)});
        setError("");
      }catch{}
    };
    const timer=setInterval(refresh,result.paymentReady?6000:20000);
    document.addEventListener("visibilitychange",refresh);
    return ()=>{active=false;clearInterval(timer);document.removeEventListener("visibilitychange",refresh)};
  },[result,busy]);
  const readContact = (node: HTMLFormElement) => {
    const values = new FormData(node);
    const next = {...form};
    for (const field of ["name","phone","address","barrio","city","recipient","mobile","invoiceDocument","invoiceName","invoiceEmail"] as const) {
      const value=values.get(field);
      if(typeof value==="string") next[field]=value.trim();
    }
    return next;
  };
  const submit = async (node: HTMLFormElement) => {
    // Safari can populate fields without dispatching change before submit.
    const form = readContact(node);
    const errors = validate(form,fast||waitForCity);
    setForm(form);
    if (busy || belowMinimum) return;
    if (!items.length) return setError("Agrega al menos un producto.");
    setAttempted(true);
    const first = Object.keys(errors)[0];
    if (first) {
      setError("");
      document.getElementById(first)?.focus();
      return;
    }
    const latest=deliveryQuote(form);
    if(latest.estimate!==freightCost.estimate||latest.quoted!==freightCost.quoted)return setError("Revisa el envío actualizado y confirma de nuevo.");
    if (!requestId) return setError("Espera un momento y vuelve a intentarlo.");
    if(fast){try{localStorage.setItem("wt_checkout_request_id",requestId)}catch{return setError("Activa el almacenamiento del navegador para recuperar la entrega al regresar del pago.")}}
    setBusy(true); setError("");
    try {
      const response = await fetch("/api/orders", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          deferAddress:fast,gameProof:benefit.discount?gameProof:undefined,reward:benefit.id, requestId, ...wiredOrderAttributionFields(origin), fulfillment: form.fulfillment, paymentChoice: method, office, rural:delivery&&!office&&form.rural, expectedShipping:freightCost.quoted?freightCost.amount:null, expectedTotal:total, quickCheckout: true,
          customer: {
            name: form.name.trim(), phone: form.phone, notes: fast?"":form.notes, needsInvoice: form.needsInvoice,
            ...(!fast&&form.other && {other:true, recipient:form.recipient,mobile:form.mobile}),
            ...(delivery && {city:form.city}),
            ...(delivery && !office && !fast && { address: form.address, barrio: form.barrio, reference: form.reference }),
            ...(form.needsInvoice && { invoiceName: form.invoiceName, invoiceDocument: form.invoiceDocument, invoiceEmail: form.invoiceEmail }),
          },
          items: items.map(item => ({ productId: item.productId, variantId: item.variantId, qty: item.qty })),
        }),
      });
      const order = await response.json();
      if (!response.ok) throw new Error(order.error || "No pudimos registrar el pedido.");
      consumeWiredAttribution();
      const nextResult: ResultState = {
        orderNumber: order.orderNumber, orderId: order.orderId, requestId,
        deliveryPending:order.deliveryPending,deliveryCity:fast?form.city:undefined,priceInfo:{catalog:savings-benefit.discount,discount:benefit.discount,rate:benefit.rate,target:benefit.target,gift:benefit.gift?.name},rewardLabel:benefit.label, cartKey: cartSignature(items),
        subtotal: Number(order.subtotal || subtotal), shipping: Number(order.shipping || 0),
        total: Number(order.total || subtotal), paymentReady: order.paymentReady === true,
        fee:order.fee, deposit:order.deposit, shippingQuoted:order.shippingQuoted,
        customer: {...form,method}, orderedItems: items.map(item => ({ name: item.name, qty: item.qty })),
      };
      setResult(nextResult);
      try {
        if(remember) {
          const {name,phone,address,barrio,city}=form;
          localStorage.setItem("wt_saved_contact",JSON.stringify(fast?{name,phone,city}:{name,phone,address,barrio,city}));
        }
        localStorage.setItem("wt_checkout_result", JSON.stringify({...nextResult,customer:{...EMPTY_FORM,method,office,fulfillment:form.fulfillment}}));
        sessionStorage.removeItem("wt_checkout_draft");
      } catch {}
      trackMetaEvent("Lead", { content_ids: items.map(item => item.sku), content_type: "product", value: subtotal, currency: "COP" });
      if(fast&&JSON.parse(localStorage.getItem("wt_checkout_result")||"{}")?.orderId!==nextResult.orderId)throw new Error("Guarda tu número de pedido y contacta a Wired antes de pagar.");
      if (nextResult.paymentReady) await openPayment(nextResult.orderId, nextResult.requestId,nextResult.total);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "No pudimos completar el pedido.");
    } finally { setBusy(false); }
  };

  const update = <K extends keyof FormState>(field: K, value: FormState[K]) => {
    setError("");
    if(field==="city")try{sessionStorage.setItem("wt_freight_city",String(value))}catch{}
    setForm(current => ({ ...current, [field]: value }));
  };
  if (checking) return <div role="status" className="p-10 text-center">Consultando tu pedido…</div>;
  if (!items.length && !result) return rollCount?<div className="mx-auto max-w-lg p-5"><Link href="/categorias/cables-y-alambres">← Seguir comprando</Link><h1 className="mt-4 text-xl font-bold">Tu carrito</h1><RollLines nine/><RollLines/></div>:<EmptyCart />;
  if (result) return <CheckoutResult result={result} whatsapp={whatsapp} busy={busy} error={error}
    onPay={async () => { setBusy(true); setError(""); try { await openPayment(result.orderId, result.requestId,result.total); } catch (payError) { setError(payError instanceof Error ? payError.message : "No pudimos abrir el pago."); } finally { setBusy(false); } }}
    onNewOrder={() => { verifiedPayment.current=null;checkoutTracked.current=false;localStorage.removeItem("wt_checkout_result"); localStorage.removeItem("wt_checkout_request_id"); const fresh = crypto.randomUUID(); localStorage.setItem("wt_checkout_request_id", fresh); setRequestId(fresh); setAttempted(false); setError(""); if (!result.cartKey || result.cartKey === cartSignature(items)) clearCart(); setResult(null); }} />;

  return (
    <div className="mx-auto max-w-[1040px] px-4 pb-24 pt-4 sm:px-6">
      <div className="mb-2 flex items-center justify-between gap-3">
        <Link href="/productos" className="inline-flex min-h-11 items-center gap-2 text-sm font-bold text-copper"><ArrowLeft size={17} /> Volver a la tienda</Link>

      </div>
      <h1 className="mb-5 font-display text-2xl font-bold text-graphite sm:text-3xl">Finalizar pedido</h1>

      {rollCount>nineCount&&<details className="mb-4 rounded-xl border bg-white p-3"><summary className="cursor-pointer text-sm font-semibold">{rollCount-nineCount} por cotizar · Se excluyen de este pago</summary><RollLines/></details>}
      <form autoComplete="on" noValidate onSubmit={event => { event.preventDefault(); void submit(event.currentTarget); }} className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_350px]">
        <div className="min-w-0 space-y-4">
        <fieldset disabled={busy} className="min-w-0">{panel}</fieldset>
        <fieldset disabled={busy} className="min-w-0 rounded-2xl border border-hair bg-white p-4 sm:p-6">
          <h2 className="mb-1 flex items-center gap-2 text-lg font-bold"><UserRound size={19} className="text-copper"/>Tus datos</h2>
          <p className="mb-4 text-sm text-muted">Compra sin crear una cuenta.</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Nombre completo" error={issues.name}><input name="name" id="name" aria-invalid={!!issues.name} required autoComplete="name" className={INPUT} value={form.name} onChange={event => update("name", event.target.value)} /></Field>
            <Field label="WhatsApp" error={issues.phone}><input name="phone" id="phone" aria-invalid={!!issues.phone} required type="tel" inputMode="numeric" autoComplete="tel" maxLength={22} placeholder="300 123 4567" className={INPUT} value={form.phone} onChange={event => update("phone", event.target.value)} /></Field>
          </div>
          <label className="flex min-h-11 items-center gap-2 text-sm font-semibold">
            <input type="checkbox" className="h-5 w-5 accent-copper" checked={remember} onChange={e=>{setRemember(e.target.checked);if(!e.target.checked)try{localStorage.removeItem("wt_saved_contact")}catch{}}}/>Recordar mis datos en este dispositivo
          </label>









        </fieldset>
        <fieldset disabled={busy} className="min-w-0 rounded-2xl border border-hair bg-white p-4 sm:p-6">
          <h2 className="mb-4 flex items-center gap-2 text-lg font-bold"><PackageCheck size={20} className="text-copper"/>Tipo de entrega</h2>
          <div className="grid grid-cols-3 gap-1.5">
            <Choice active={delivery&&!office} onClick={()=>{update("fulfillment","DELIVERY");update("office",false)}} icon={<Truck size={21}/>} title="A domicilio"/>
            <Choice active={office} onClick={()=>{update("fulfillment","DELIVERY");update("office",true)}} icon={<Building2 size={21}/>} title="Reclamar en oficina"/>
            <Choice active={!delivery} onClick={()=>{update("fulfillment","PICKUP");update("office",false)}} icon={<Store size={21}/>} title="Recoger en Wired"/>
          </div>
          {delivery ? <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {!office && !fast && !waitForCity && <>
              <div className="sm:col-span-2"><Field label="Dirección" error={issues.address}><input name="address" id="address" aria-invalid={!!issues.address} required autoComplete="shipping street-address" placeholder="Calle, número, apartamento o local" className={INPUT} value={form.address} onChange={event => update("address", event.target.value)} /></Field></div>
              <Field label="Barrio o vereda" error={issues.barrio}><input name="barrio" id="barrio" aria-invalid={!!issues.barrio} required autoComplete="shipping address-level3" className={INPUT} value={form.barrio} onChange={event => update("barrio", event.target.value)} /></Field>
            </>}
            <div className={office?"sm:col-span-2":""}>
            <Field label="Ciudad de envío" error={issues.city}><input name="city" id="city" list="towns" placeholder="Escribe tu municipio" aria-invalid={!!issues.city} required autoComplete="shipping address-level2" className={INPUT} value={form.city} onChange={event => update("city", event.target.value)} /></Field>
              <datalist id="towns">{Array.from(new Set([...shippingTowns,...towns])).sort((a,b)=>a.localeCompare(b,"es")).map(t=><option key={t} value={t}/>)}</datalist>
            </div>
            {!office&&<label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" checked={form.rural} onChange={e=>update("rural",e.target.checked)} className="size-5 accent-copper"/>Mi dirección está en una vereda o zona rural</label>}
            {fast&&<p className="text-sm font-semibold text-copper sm:col-span-2">Al volver de {gateway}, completa tu dirección de entrega en {form.city}.</p>}
            <div className="rounded-xl border border-cyan-200 bg-cyan-50 p-3 text-sm sm:col-span-2" aria-live="polite">
              <div className="flex flex-wrap justify-between gap-2"><b>{freightCost.label}</b><b>{freightCost.estimate?(freightCost.quoted?"Envío ":"Envío estimado ")+formatCOP(freightCost.estimate):freightCost.quoted?"Gratis":"Por cotizar"}</b></div>
              {!!freightCost.estimate&&!freightCost.quoted&&<p className="mt-1 text-xs">Wired confirma el valor según peso y volumen antes del pago final.</p>}
            </div>
            {office && <p className="rounded-xl bg-cyan-50 p-3 text-sm leading-relaxed sm:col-span-2">Reclama en una oficina de Interrapidísimo. Abonas <strong>$25.000</strong> en línea y pagas el saldo al recoger. Confirmaremos la oficina antes del despacho.</p>}
          </div> : <p className="mt-3 rounded-lg bg-slate-50 p-3 text-sm">Sin costo de envío ni recargo. Coordinamos por WhatsApp el lugar y la hora de recogida.</p>}
          {!fast&&!waitForCity&&<>          <label className="mt-3 flex min-h-11 items-center gap-2 text-sm font-semibold"><input className="h-5 w-5 accent-copper" type="checkbox" checked={form.other} onChange={e=>update("other",e.target.checked)}/>Lo recibe otra persona</label>
          {form.other && <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Nombre de quien recibe" error={issues.recipient}><input name="recipient" id="recipient" required autoComplete="section-recipient shipping name" className={INPUT} value={form.recipient} onChange={e=>update("recipient",e.target.value)}/></Field>
            <Field label="Celular de quien recibe" error={issues.mobile}><input name="mobile" id="mobile" required type="tel" autoComplete="section-recipient shipping tel" className={INPUT} value={form.mobile} onChange={e=>update("mobile",e.target.value)}/></Field>
          </div>}
          <details className="mt-4 border-t border-hair">
            <summary className="cursor-pointer py-3 text-sm font-semibold text-copper">Añadir una nota</summary>
            {delivery && !office && <div className="sm:col-span-2"><Field label="Referencia (opcional)"><input className={INPUT} value={form.reference} onChange={event => update("reference", event.target.value)} placeholder="Portería, local o indicación" /></Field></div>}
            <div className="sm:col-span-2"><Field label="Nota (opcional)"><textarea rows={2} className={INPUT} value={form.notes} onChange={event => update("notes", event.target.value)} /></Field></div>
          </details></>}
        </fieldset>
        <fieldset disabled={busy} className="min-w-0 rounded-2xl border border-hair bg-white p-4 sm:p-6">
          <h2 className="mb-4 flex items-center gap-2 text-lg font-bold"><Wallet size={20} className="text-copper"/>Método de pago</h2>
          <div className="space-y-2">
          {([
            ["IION",CreditCard,"Pagar en línea con "+gateway,onlineDetail],
            ["PAY_LATER",Banknote,delivery?"Contraentrega":"Pagar en Wired",!delivery?"Sin envío ni recargo de recaudo.":office?"Abona $25.000 y paga el saldo al recoger. Incluye recargo del 4% sobre productos.":"Paga al recibir. Recargo del 4% sobre los productos."],
            ["WHATSAPP",Landmark,"Consignación o transferencia","Sin recargo. Solicita los datos de Wired y envía el comprobante por WhatsApp."],
          ] as const).map(([code,Icon,title,detail])=>office && code!=="PAY_LATER" ? null :
            <label key={code} className={"flex cursor-pointer items-center gap-3 rounded-xl border p-3 "+(method===code?"border-copper bg-cyan-50 ring-1 ring-copper":"border-hair")}>
              <input type="radio" name="method" value={code} className="h-4 w-4 shrink-0 accent-copper" checked={method===code} onChange={()=>update("method",code)}/>
              <Icon size={21} className="hidden shrink-0 sm:block"/><span><strong className="block text-sm">{title}</strong><span className="block text-xs leading-5 text-slate-dark">{detail}</span></span>
            </label>)}
          </div>
        </fieldset>
        <fieldset disabled={busy} className="rounded-xl border border-hair bg-white px-4 pb-2">
          <label className="mt-2 flex min-h-11 items-center gap-2 text-sm font-semibold"><input type="checkbox" className="h-5 w-5 accent-copper" checked={form.needsInvoice} onChange={e => { update("needsInvoice", e.target.checked); if (e.target.checked && !form.invoiceName) update("invoiceName", form.name); }} />
            Necesito factura electrónica a mi nombre o empresa
          </label>
          {form.needsInvoice && <div className="grid gap-3 sm:grid-cols-2">

            <div className="sm:col-span-2"><Field label="Nombre o razón social" error={issues.invoiceName}><input name="invoiceName" id="invoiceName" aria-invalid={!!issues.invoiceName} required autoComplete="organization" className={INPUT} value={form.invoiceName} onChange={event => update("invoiceName", event.target.value)} /></Field></div>
            <Field label="Documento o NIT" error={issues.invoiceDocument}><input name="invoiceDocument" id="invoiceDocument" aria-invalid={!!issues.invoiceDocument} required maxLength={50} className={INPUT} value={form.invoiceDocument} onChange={event => update("invoiceDocument", event.target.value)} placeholder="Incluye dígito de verificación si aplica" /></Field>
            <Field label="Correo para la factura" error={issues.invoiceEmail}><input name="invoiceEmail" id="invoiceEmail" aria-invalid={!!issues.invoiceEmail} required type="email" inputMode="email" autoComplete="email" className={INPUT} value={form.invoiceEmail} onChange={event => update("invoiceEmail", event.target.value)} /></Field>
          </div>}
        </fieldset>
        </div>
        <fieldset disabled={busy} className="rounded-2xl border border-hair bg-white min-w-0 p-4 shadow-sm lg:sticky lg:top-4">
          <h2 className="-mx-4 -mt-4 flex items-center gap-2 rounded-t-2xl bg-graphite p-4 text-lg font-bold text-white"><ReceiptText size={19} className="text-neon"/>Resumen del pedido ({itemCount})</h2>
          <div className="my-3 border-b border-hair pb-3 text-sm">
            <div className="mt-3 divide-y divide-hair">
              {items.map((item, index) => <article key={`${item.productId}:${item.variantId || ""}`} className="flex flex-wrap items-center gap-1 py-3">
                <div className="min-w-0 flex-1"><p className="break-words text-sm font-bold">{item.name}</p><AndesColors item={item} index={index}/>{getDiscountPricing(item.price,item.sku).savings>0 && <p className="text-xs text-green"><del className="text-muted">{formatCOP(getDiscountPricing(item.price,item.sku).original)}</del> · -{getDiscountPricing(item.price,item.sku).discountPercent}%</p>}<p className="text-xs text-muted">{formatCOP(getPublicPrice(item.price,item.sku))} c/u</p><p className="text-xs font-bold">{formatCOP(getPublicPrice(item.price,item.sku)*item.qty)}{getDiscountPricing(item.price,item.sku).savings>0&&<span className="text-green"> · Ahorras {formatCOP(getDiscountPricing(item.price,item.sku).savings*item.qty)}</span>}</p></div>
                <button type="button" aria-label={`Quitar una unidad de ${item.name}`} onClick={() => updateQty(index, -1)} className="flex h-10 w-9 items-center justify-center rounded-lg border border-hair"><Minus size={16} /></button>
                <strong className="min-w-5 text-center">{item.qty}</strong>
                <button type="button" aria-label={`Agregar una unidad de ${item.name}`} onClick={() => updateQty(index, 1)} className="flex h-10 w-9 items-center justify-center rounded-lg border border-hair"><Plus size={16} /></button>
                <button type="button" aria-label={`Eliminar ${item.name}`} onClick={() => removeItem(index)} className="flex h-10 w-9 items-center justify-center text-alert"><Trash2 size={17} /></button>
                {item.parts&&<div className="w-full"><KitLines products={recommendations} sku={item.sku} qty={item.qty} parts={item.parts}/></div>}
              </article>)}
            </div>

          </div>

          <RollLines nine/>
          <div className="mb-3">{giftChoices}</div>
          <div aria-live="polite" className="space-y-2 text-sm">
            <PriceLines net={subtotal} catalog={savings-benefit.discount} discount={benefit.discount} rate={benefit.rate} target={benefit.target} gift={benefit.gift?.name}/>


            <div className="flex justify-between"><span>{!freightCost.quoted&&freightCost.estimate?"Envío estimado":"Envío"}</span><span>{freightCost.estimate?formatCOP(freightCost.estimate):freightCost.quoted?"Gratis":"Por cotizar"}</span></div>
            {fee>0 && <div className="flex justify-between"><span>Contraentrega (4%)</span><span>{formatCOP(fee)}</span></div>}
            <div className="flex items-center justify-between border-t border-hair pt-3 font-bold"><span>{freightCost.quoted?"Total":freightCost.estimate?"Total estimado":"Total sin envío"}</span><strong className="text-xl">{formatCOP(previewTotal)}</strong></div>
            <p className="text-right text-xs text-muted">IVA incluido en el precio de los productos</p>
            {office && balance>=0 && <div className="rounded-xl bg-cyan-50 p-3"><div className="flex justify-between font-bold"><span>Anticipo</span>{formatCOP(deposit)}</div><div className="mt-1 flex flex-wrap justify-between"><span>{!freightCost.quoted&&freightCost.estimate?"Saldo estimado":"Al reclamar"}</span>{formatCOP(previewTotal-deposit)}{!freightCost.quoted&&!freightCost.estimate?" + envío":""}</div></div>}
          </div>
          {error && <p className="mt-3 flex gap-2 text-sm text-alert" role="alert"><AlertCircle size={18} className="shrink-0" />{error}</p>}
          {belowMinimum && <p role="alert" className="mt-3 text-sm text-alert">{subtotal<MIN_PRODUCTS?missingMinimum(subtotal):office?"El pedido debe cubrir el anticipo de $25.000.":"El pago mínimo es $5.000."} <Link href="/productos" className="underline">Agregar productos</Link></p>}
          <button type="submit" disabled={busy || !items.length || belowMinimum} className="mt-5 inline-flex min-h-14 w-full items-center justify-center gap-2 rounded-xl bg-neon px-5 font-bold text-graphite shadow-md transition hover:bg-cyan-200 disabled:opacity-60">
            {busy ? <><Loader2 className="animate-spin" size={19} /> Procesando…</> : office ? "Abonar $25.000 →" : method==="IION" ? (instant?`Pagar ${formatCOP(total)} con ${gateway} →`:"Solicitar total para pagar →") : method==="WHATSAPP"?"Continuar con transferencia →":delivery?"Confirmar contraentrega →":"Confirmar recogida →"}
          </button>
          <p className="mt-3 flex items-center justify-center gap-1 text-xs text-muted"><LockKeyhole size={14}/>{office||method==="IION"?(instant?"Pago seguro con "+gateway:"El pago se habilitará aquí al confirmar el pedido."):"Sin cobro en este paso"}</p>
          <p className="mt-3 text-center text-xs text-muted">Al confirmar aceptas las <Link className="underline" href="/politicas-comerciales" target="_blank">políticas comerciales</Link> de Wired.</p>
        </fieldset>
      </form>
    </div>
  );
}

function cartSignature(items: {productId: string; variantId?: string | null; qty: number}[]) {
  return JSON.stringify(items.map(item => [item.productId, item.variantId || "", item.qty]));
}

function validate(form: FormState,fast=false) {
  const errors: Partial<Record<keyof FormState, string>> = {};
  const email = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (form.name.trim().length < 2) errors.name = "Escribe tu nombre completo.";
  if (!/^(57)?3\d{9}$/.test(form.phone.replace(/\D/g, ""))) errors.phone = "Usa un celular de 10 dígitos que empiece por 3.";
  if (form.fulfillment === "DELIVERY") {
    if (form.city.trim().length < 2) errors.city = "Indica tu ciudad o municipio.";
    if (!fast && !form.office && form.barrio.trim().length < 2) errors.barrio = "Escribe tu barrio o vereda.";
    if (!fast && !form.office && form.address.trim().length < 4) errors.address = "Completa la dirección de entrega.";
  }
  if(!fast&&form.other) {
    if(form.recipient.trim().length<2) errors.recipient="Indica quién recibe.";
    if(!/^(57)?3\d{9}$/.test(form.mobile.replace(/\D/g,""))) errors.mobile="Revisa el celular de quien recibe.";
  }
  if (form.needsInvoice) {
    if (form.invoiceName.trim().length < 2) errors.invoiceName = "Escribe el nombre o razón social.";
    if (form.invoiceDocument.replace(/\D/g, "").length < 5) errors.invoiceDocument = "Escribe el documento o NIT.";
    if (!email.test(form.invoiceEmail.trim())) errors.invoiceEmail = "Revisa el correo de facturación.";
  }
  return errors;
}

const towns = "Arauca|Armenia|Barranquilla|Bello|Bogotá|Bucaramanga|Buga|Cali|Cartagena|Caucasia|Chía|Cúcuta|Dosquebradas|Duitama|Envigado|Facatativá|Florencia|Floridablanca|Fusagasugá|Girardot|Ibagué|Inírida|Ipiales|Itagüí|Leticia|Manizales|Medellín|Mitú|Mocoa|Montería|Mosquera|Neiva|Palmira|Pasto|Pereira|Popayán|Puerto Carreño|Quibdó|Riohacha|San Andrés|San José del Guaviare|Santa Marta|Sincelejo|Soacha|Sogamoso|Soledad|Tunja|Valledupar|Villavicencio|Yopal|Zipaquirá".split("|");
function Choice({ active, onClick, icon, title }: { active: boolean; onClick: () => void; icon: React.ReactNode; title: string }) {
  return <button type="button" aria-pressed={active} onClick={onClick} className={`flex min-h-24 flex-col items-center justify-center gap-2 rounded-xl border-2 px-1 text-xs sm:text-sm font-bold ${active ? "border-copper bg-cyan-50 text-graphite" : "border-hair bg-white text-muted"}`}>{icon}{title}</button>;
}
function Field({ label, children, error }: { label: string; children: React.ReactNode; error?: string }) {
  return <label className="block min-w-0 text-sm font-semibold text-slate-dark">{label}<span className="mt-1 block">{children}</span>{error && <span role="alert" className="mt-1 block text-xs text-red-700">{error}</span>}</label>;
}
function CheckoutResult({ result, whatsapp, onPay, busy, error, onNewOrder }: { result: ResultState; whatsapp: string; onPay: () => void; busy: boolean; error: string; onNewOrder: () => void }) {
  const currentGateway=useGateway();
  const gateway=result.gateway||currentGateway;
  const [saved,setSaved]=useState(false);
  const priced = result.shippingQuoted || result.customer.fulfillment==="PICKUP";
  const transfer = result.customer.method==="WHATSAPP";
  const cod = result.customer.method==="PAY_LATER";
  const message = [`Hola Wired, registré el pedido ${result.orderNumber}.`, transfer?"Quiero confirmar el total y los datos para la transferencia. Enviaré el comprobante por aquí.":result.deposit?"Quiero confirmar la oficina, el abono y el saldo.":cod?"Quiero confirmar mi pedido contraentrega.":"Quiero confirmar el total y el pago en línea."].join(" ");
  return <div className="mx-auto max-w-[680px] px-4 py-10 sm:py-16"><section className="rounded-3xl border border-hair bg-white p-5 text-center shadow-lg sm:p-9">
    {result.paid ? <CheckCircle2 className="mx-auto text-green" size={54} /> : <PackageCheck className="mx-auto text-copper" size={54} />}
    <h1 className="mt-4 font-display text-3xl font-bold">{result.paid ? "Pago aprobado" : result.depositPaid ? "Anticipo recibido" : result.review ? "Pago en revisión" : result.waiting ? "Pago en proceso" : result.paymentReady ? "Pedido listo para pagar" : transfer || (cod&&!result.deposit) ? "Pedido registrado" : "Pendiente de confirmación"}</h1><p className="mt-2 font-mono text-sm font-bold text-muted">{result.orderNumber}</p>
    <p className="mt-3 text-sm text-muted">{result.paid ? "Recibimos el pago completo." : result.waiting ? "Mercado Pago está procesando tu pago. Evita pagar de nuevo." : result.review || error ? "Consulta el estado con Wired antes de volver a pagar." : result.depositPaid ? "Descontamos tu anticipo. Paga el saldo al reclamar en oficina." : result.deposit && !result.paymentReady ? "Al confirmar el pedido podrás abonar en esta página." : result.deposit ? "Completa el anticipo de $25.000 una sola vez. Si ya pagaste, actualiza para verificar." : transfer ? "Confirma el total y los datos bancarios por WhatsApp. Envía el comprobante en ese chat para verificarlo." : result.customer.fulfillment==="PICKUP" && cod ? "Paga al recoger en Wired. Coordinaremos la hora por WhatsApp." : cod ? "Paga al recibir. Te contactaremos para confirmar la entrega." : result.paymentReady ? "Completa el pago con "+gateway+"." : "Estamos confirmando el envío. Aquí aparecerán el total final y el botón de pago. Puedes volver a esta página desde este dispositivo."}</p>
    {result.paid&&result.deliveryPending&&!saved&&<><DeliveryAfterPayment city={result.deliveryCity||""} requestId={result.requestId} orderId={result.orderId} onSaved={()=>{setSaved(true);try{const old=JSON.parse(localStorage.getItem("wt_checkout_result")||"{}");if(old.orderId===result.orderId)localStorage.setItem("wt_checkout_result",JSON.stringify({...old,deliveryPending:false}))}catch{}}}/><a href={waLink(whatsapp,"Necesito ayuda con la dirección del pedido "+result.orderNumber)} target="_blank" rel="noopener noreferrer" className="text-sm underline">Ayuda con la entrega</a></>}
    {result.paid&&result.deliveryCity&&(saved||!result.deliveryPending)&&<p role="status" className="mt-4 font-bold text-green">Dirección de entrega registrada</p>}
    <div className="mt-5 space-y-2 rounded-xl bg-paper p-4 text-left text-sm">
      {result.priceInfo?<PriceLines net={result.subtotal} {...result.priceInfo}/>:<>{result.rewardLabel&&<p>{result.rewardLabel}</p>}<div className="flex justify-between">Productos<strong>{formatCOP(result.subtotal)}</strong></div></>}

      {!!result.fee && <div className="flex justify-between">Contraentrega (4%)<strong>{formatCOP(result.fee)}</strong></div>}
      <div className="flex justify-between">Envío<strong>{priced?formatCOP(result.shipping):"Por cotizar"}</strong></div>
      <div className="flex justify-between border-t pt-2">{priced?"Total":"Total sin envío"}<strong>{formatCOP(result.total)}</strong></div>
      <p className="text-right text-xs text-muted">IVA incluido en productos</p>
      {!!result.deposit && !result.paid && <><div className="flex justify-between">{result.depositPaid?"Anticipo recibido":"Anticipo requerido"}<strong>{formatCOP(result.deposit)}</strong></div><div className="flex flex-wrap justify-between">Saldo tras el abono<strong>{formatCOP(result.total-result.deposit)}{!priced && " + envío"}</strong></div></>}
    </div>
    {!result.paid && !result.depositPaid && !result.review && (!!result.deposit || result.customer.method==="IION") && <button className="mt-4 text-sm font-bold underline" onClick={()=>window.location.reload()}>Actualizar estado del pedido</button>}
    {!result.paid && result.paymentReady && <button type="button" onClick={onPay} disabled={busy} className="mt-5 flex min-h-14 w-full items-center justify-center gap-2 rounded-xl bg-copper px-4 font-bold text-white disabled:opacity-60">{busy ? <Loader2 className="animate-spin" size={19} /> : <Wallet size={19} />} {result.deposit?"Abonar $25.000":`Pagar ${formatCOP(result.total)} con ${gateway}`}</button>}
    {error && <p role="alert" className="mt-3 rounded-lg bg-red-50 p-3 text-sm font-semibold text-alert">{error}</p>}
    {transfer && !result.paid && <a href={waLink(whatsapp, message)} target="_blank" rel="noopener noreferrer" className="mt-3 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-green px-4 font-bold text-green"><MessageCircle size={18} /> {transfer?"Coordinar transferencia por WhatsApp":"Hablar con un asesor"}</a>}
    {(!result.paid||!result.deliveryPending||saved)&&<button type="button" onClick={onNewOrder} className="mt-3 min-h-12 w-full text-sm font-semibold text-muted underline underline-offset-4">Hacer otro pedido</button>}
  </section></div>;
}
function EmptyCart() {
  return <div className="mx-auto max-w-[600px] px-5 py-16 text-center"><ShoppingCart size={48} className="mx-auto text-copper" /><h1 className="mt-4 font-display text-2xl font-bold text-graphite">Tu carrito está vacío</h1><p className="mt-2 text-muted">Selecciona tus productos para iniciar el pago.</p><Link href="/productos" className="mt-6 inline-flex min-h-14 items-center justify-center rounded-xl bg-copper px-6 font-bold text-white">Explorar productos</Link></div>;
}
