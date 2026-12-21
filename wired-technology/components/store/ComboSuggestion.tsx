"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Gift, Minus, Plus, ShoppingCart, X } from "lucide-react";
import { useCart } from "./CartProvider";
import { formatCOP, getDiscountPricing } from "@/lib/utils";
import { galleryUrl } from "@/lib/gallery-url";
import { trackMetaEvent } from "@/lib/meta-events";

const kits = [
  {sku:"WT-FP-0004", title:"Caja de herramientas Hogar", parts:[
    ["WT-FV-0320","1 caja para herramientas"],["WT-FV-0364","1 martillo con mango de madera"],
    ["WT-FV-0329","2 destornilladores"],["WT-FP-0383","1 alicate de 8″"],
    ["WT-FP-0384","1 pinza de 8″"],["WT-FV-0338","1 hombre solo de 10″"],
    ["WT-FV-0193","1 bisturí"],["WT-FV-0314","1 probador de energía"],["WT-FV-0325","1 linterna recargable"]
  ]},
  {sku:"WT-FP-0006",title:"Lavaplatos completo",parts:[
    ["","1 lavaplatos con escurridor"],["WT-FP-0106","1 sifón en P de 1½″ × 1½″"],
    ["WT-FV-0096","1 canastilla para lavaplatos"],["WT-FV-0101","1 manguera de acople plástico"],
    ["WT-FV-0095","1 llave de lavaplatos"],["WT-FP-0093","1 cinta de teflón"]
  ]},
  {sku:"WT-FP-0001",title:"Dos pares de botas",parts:[["WT-FV-0076 WT-FV-0407 WT-FV-0408","2 pares de botas de caucho. Confirma tallas y colores con Wired."]]},
  {sku:"WT-FP-0002",title:"Amarras surtidas",parts:[["WT-FV-0363","24 amarras plásticas en distintas medidas"]]},
  {sku:"WT-FP-0003",title:"Caja de aerosoles",parts:[["WT-FV-0077","24 aerosoles de 400 ml. Confirma los colores disponibles."]]},
  {sku:"WT-FP-0005",title:"Caja de discos de corte",parts:[["WT-FV-0075","100 discos de corte. Confirma la medida antes de comprar."]]}
];

export function ComboSuggestion({sku,name}:{sku:string;name:string}) {
  const { recommendations, items, addItem }=useCart();
  const kit=kits.find(k=>k.parts.some(([ids])=>ids.split(" ").includes(sku)));
  const combo=kit && recommendations.find(p=>p.sku===kit.sku && p.price>0 && !p.hasVariants);
  const dialog=useRef<HTMLDialogElement>(null);
  const trigger=useRef<HTMLButtonElement>(null);
  const [qty,setQty]=useState(1);
  const [visible,setVisible]=useState(false);
  const comboId=combo?.id;
  useEffect(()=>{
    if(!comboId)return;
    const key="wired:combo:"+comboId;
    try { if(sessionStorage.getItem(key))return; } catch {}
    setVisible(true);
  },[comboId]);
  useEffect(()=>{
    const el=dialog.current;
    if(!visible || !el)return;
    el.showModal();
    const previous=document.body.style.overflow;
    document.body.style.overflow="hidden";
    return ()=>{el.close();document.body.style.overflow=previous};
  },[visible]);
  if(!kit || !combo)return null;
  const remaining=Math.max(0,999-items.filter(i=>i.productId===combo.id).reduce((sum,i)=>sum+i.qty,0));
  const price=getDiscountPricing(combo.price,combo.sku);
  const close=(restore=true)=>{
    try{sessionStorage.setItem("wired:combo:"+combo.id,"1")}catch{}
    setVisible(false);
    if(restore)requestAnimationFrame(()=>trigger.current?.focus({preventScroll:true}));
  };
  const add=()=>{
    if(qty>remaining)return;
    close(false);
    addItem({productId:combo.id,name:combo.name,slug:combo.slug,sku:combo.sku,price:combo.price,qty,variantId:null,image:combo.image});
    trackMetaEvent("AddToCart",{content_ids:[combo.sku],content_type:"product",content_name:combo.name,value:price.current*qty,currency:"COP",num_items:qty});
  };
  return <>
    <button type="button" ref={trigger} aria-haspopup="dialog" onClick={()=>{setQty(1);setVisible(true)}} className="mb-4 flex w-full items-center gap-3 rounded-2xl bg-graphite p-4 text-left text-white">
      <Gift size={24} className="shrink-0 text-neon"/><span className="flex-1"><span className="block text-xs font-bold uppercase tracking-wider text-neon">Ver combo recomendado</span><strong>{kit.title}</strong></span><span className="font-bold">{formatCOP(price.current)}</span>
    </button>
    <dialog ref={dialog} aria-labelledby="wired-kit-title" onCancel={e=>{e.preventDefault();close()}} onClick={e=>{if(e.target===e.currentTarget)close()}} className="fixed inset-0 m-auto w-[min(94vw,640px)] max-w-none overflow-hidden rounded-3xl bg-white p-0 text-ink shadow-2xl backdrop:bg-black/65">
      <div className="flex max-h-[86dvh] flex-col">
        <div className="flex shrink-0 items-center gap-3 bg-graphite p-4 text-white sm:p-5">
          {combo.image && <img src={galleryUrl(combo.image)} alt="" className="size-16 shrink-0 rounded-xl bg-white object-contain sm:size-20"/>}
          <div className="flex-1"><p className="text-[10px] font-bold uppercase tracking-wider text-neon sm:text-xs">Combo recomendado · -{price.discountPercent}%</p><h2 id="wired-kit-title" className="mt-1 font-display text-xl font-bold leading-tight sm:text-3xl">{kit.title}</h2></div>
          <button type="button" aria-label="Cerrar recomendación" onClick={()=>close()} className="grid size-10 shrink-0 place-items-center rounded-full bg-white/10 hover:text-neon"><X/></button>
        </div>
        <div className="min-h-0 overflow-y-auto overscroll-contain px-4 py-3 sm:px-6">
          <h3 className="mb-2 text-sm font-bold">Cada combo incluye</h3>
          <ul className="divide-y divide-hair">{kit.parts.map(([ids,label])=><li key={label} className={"flex items-center gap-2 px-2 py-2 text-sm "+(ids.split(" ").includes(sku)?"rounded-lg bg-cyan-50 font-bold text-copper":"")}><Check size={16} className="shrink-0 text-copper"/>{label}</li>)}</ul>
          <p className="mt-3 text-xs text-slate-dark">Disponibilidad por confirmar. El envío se cotiza según el destino.</p>
        </div>
        <div className="shrink-0 border-t border-hair p-4 sm:px-6">
          <div className="flex items-center justify-between gap-2">
            <div><p className="mb-1 text-xs font-semibold">¿Cuántos combos?</p><div className="flex items-center rounded-xl border border-hair"><button type="button" aria-label="Quitar un combo" disabled={qty<=1} onClick={()=>setQty(q=>q-1)} className="grid size-10 place-items-center disabled:opacity-30"><Minus size={18}/></button><strong className="min-w-7 text-center">{qty}</strong><button type="button" aria-label="Sumar un combo" disabled={qty>=remaining} onClick={()=>setQty(q=>q+1)} className="grid size-10 place-items-center disabled:opacity-30"><Plus size={18}/></button></div></div>
            <div aria-live="polite" className="text-right"><del className="block text-xs text-muted">{formatCOP(price.original*qty)}</del><strong className="block text-xl sm:text-2xl">{formatCOP(price.current*qty)}</strong><span className="block text-xs font-bold text-green">Te ahorras {formatCOP(price.savings*qty)}</span></div>
          </div>
          <button type="button" onClick={add} disabled={qty>remaining} className="mt-3 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-neon font-bold text-graphite hover:bg-cyan-200 disabled:opacity-60"><ShoppingCart size={19}/>{remaining?"Agregar combo al carrito":"Máximo en el carrito"}</button>
          <button type="button" onClick={()=>close()} className="mt-1 min-h-10 w-full truncate text-sm font-semibold underline underline-offset-4">Seguir viendo {name}</button>
        </div>
      </div>
    </dialog>
  </>;
}
