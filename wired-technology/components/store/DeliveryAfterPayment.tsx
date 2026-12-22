"use client";
import {useState} from "react";
export function DeliveryAfterPayment({city,orderId,requestId,onSaved}:{city:string;orderId:string;requestId:string;onSaved:()=>void}){
 const [error,setError]=useState(""),[busy,setBusy]=useState(false);
 const input="block mt-1 rounded-lg w-full border border-hair bg-white p-3 text-base font-normal text-graphite";
 return <form className="my-5 space-y-3 rounded-2xl border border-cyan-300 bg-cyan-50 p-4 text-left text-sm font-semibold text-graphite" autoComplete="on" onSubmit={async e=>{
  e.preventDefault();if(busy)return;
  const data=Object.fromEntries(new FormData(e.currentTarget));
  setBusy(true);setError("");
  try{
   const response=await fetch("/api/checkout-payment",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({...data,orderId,requestId})});
   const body=await response.json();
   if(!response.ok||!body.ok)throw Error(body.error||"Intenta guardar de nuevo.");
   onSaved();
  }catch(err){setError(err instanceof Error?err.message:"No pudimos guardar tu dirección.")}
  finally{setBusy(false)}
 }}>
 <h2 className="text-xl font-bold">Completa tu entrega en {city}</h2>
 <p className="font-normal">Tu pago ya está aprobado. Necesitamos estos datos para despachar.</p>
 <label className="block">Dirección urbana<input name="address" className={input} required minLength={4} maxLength={180} autoComplete="shipping street-address" placeholder="Calle, número y apartamento"/></label>
 <label className="block">Barrio<input name="barrio" className={input} required minLength={2} maxLength={90} autoComplete="shipping address-level3"/></label>
 <label className="block">Indicaciones (opcional)<input name="reference" maxLength={140} className={input}/></label>
 <details><summary className="cursor-pointer">Lo recibe otra persona</summary>
 <label className="mt-3 block">Nombre<input name="recipient" className={input} autoComplete="section-recipient shipping name"/></label>
 <label className="mt-3 block">Celular<input name="mobile" type="tel" className={input} autoComplete="section-recipient shipping tel"/></label></details>
 {error&&<p role="alert" className="text-alert">{error}</p>}
 <button type="submit" disabled={busy} className="w-full rounded-xl bg-graphite p-3 font-bold text-white">{busy?"Guardando…":"Guardar dirección de entrega"}</button>
 </form>
}