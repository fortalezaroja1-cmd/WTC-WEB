"use client";

import {createContext,useContext,useEffect,useState,type ReactNode} from "react";
import {useCart,type CartRecommendation,type CartItem} from "./CartProvider";
import {galleryUrl} from "@/lib/gallery-url";
import {rangePrice,getPublicPrice} from "@/lib/utils";
import Link from "next/link";
import {Trash2} from "lucide-react";
import {rolls,rollImages,type Roll} from "@/lib/rolls";
import {formatCOP,waLink} from "@/lib/utils";

const swatches:Record<string,string>={Verde:"#087847",Blanco:"#fff",Negro:"#141414",Rojo:"#dc2626"};
const storageKey="wired_roll_queries_v1";
const keyFor=(roll:Roll,index:number)=>(roll.mode==="andes"?"WT-C9H-AL-100":roll.sku)+"-"+(roll.mode==="aluminio"&&index>=0?roll.colors[index]:Math.max(0,index));
const choices=rolls.flatMap(roll=>(roll.mode==="aluminio"?[...roll.colors,"Sin elegir"]:roll.colors).map((color,i)=>{
  const index=i<roll.colors.length?i:-1;
  return {
  roll,color,index,id:keyFor(roll,index),max:roll.amount?80:999
}}));
type Counts=Record<string,number>;
type Requests=Record<string,{qty:number;note:string}>;
const requestKey="wt_quote_cart_v1";
type State={nineCount:number;quotes:CartRecommendation[];requests:Requests;edit:(sku:string,delta:number,note?:string)=>void;counts:Counts;count:number;ready:boolean;change:(id:string,n:number)=>void;show:()=>void;phone:string};
const Context=createContext<State|null>(null);
export function useRollCart(){
 const state=useContext(Context);
 if(!state)throw new Error("Carrito de consultas no disponible");
 return state;
}
export function RollProvider({children,show,phone,quotes}:{quotes:CartRecommendation[];children:ReactNode;show:()=>void;phone:string}){
 const [requests,save]=useState<Requests>({});
 useEffect(()=>{
   try{
     const raw=JSON.parse(localStorage.getItem(requestKey)||"{}");
     const cleaned:Requests={};
     for(const {sku} of quotes){
       const line=raw?.[sku];
       if(Number.isInteger(line?.qty)&&line.qty>0)cleaned[sku]={qty:Math.min(999,line.qty),note:String(line.note||"").slice(0,120)};
     }
     save(cleaned);
   }catch{}
 },[]);
 function edit(sku:string,delta:number,note?:string){
   save(prev=>{
     const next={...prev};
     const qty=Math.min(999,(prev[sku]?.qty||0)+delta);
     if(qty>0)next[sku]={qty,note:note??prev[sku]?.note??""};
     else delete next[sku];
     return next;
   });
 }
 const [counts,set]=useState<Counts>({});
 const [ready,start]=useState(false);
 useEffect(()=>{
   try{
     const stored=JSON.parse(localStorage.getItem(storageKey)||"{}");
     const valid:Counts={};
     for(const {id,max} of choices)if(Number.isInteger(stored?.[id])&&stored[id]>0)valid[id]=Math.min(max,stored[id]);
     set(valid);
   }catch{}
   start(true);
 },[]);
 useEffect(()=>{if(ready)try{localStorage.setItem(storageKey,JSON.stringify(counts))}catch{}},[ready,counts]);
 useEffect(()=>{if(ready)try{localStorage.setItem(requestKey,JSON.stringify(requests))}catch{}},[ready,requests]);
 function change(id:string,n:number){
   const item=choices.find(c=>c.id===id);
   if(!item||!Number.isInteger(n))return;
   set(prev=>{
     const next={...prev};
     const value=Math.min(item.max,(prev[id]||0)+n);
     if(value>0)next[id]=value;else delete next[id];
     return next;
   });
 }
 return <Context.Provider value={{nineCount:choices.reduce((sum,c)=>sum+(c.roll.mode==="andes"?counts[c.id]||0:0),0),quotes,requests,edit,ready,counts,change,show,phone,count:quotes.reduce((n,p)=>n+(requests[p.sku]?.qty||0),0)+Object.values(counts).reduce((s,n)=>s+n,0)}}>{children}</Context.Provider>;
}

export function RollPicker({roll,index,onView,compact=false}:{roll:Roll;index:number;onView:(index:number)=>void;compact?:boolean}){
 const {counts,change,show,ready}=useRollCart();
 const id=keyFor(roll,index);
 const [input,set]=useState("1");
 const cart=useCart();
 const product=cart.recommendations.find(p=>p.sku===roll.sku);
 const variant=product?.variants.find(v=>v.name===roll.colors[index]);
 const existing=roll.amount?(variant?cart.items.find(p=>p.variantId===variant.id)?.qty||0:0):counts[id]||0;
 const room=Math.max(0,(roll.amount?variant?.stock??0:999)-existing);
 const qty=Number(input);
 const valid=Number.isInteger(qty)&&qty>0&&qty<=room;
 const colors=roll.colors;
 const name=colors[index];
 return <div className="space-y-3 text-graphite">
   {colors.length>0&&<div>
     <p className="mb-2 text-sm">Color elegido · <b>{name}</b></p>
     <div className="flex flex-wrap gap-2">{colors.map((color,i)=><button key={color} type="button" title={color} aria-label={"Elegir "+color} aria-pressed={i===index} onClick={()=>onView(i)}
       className={"flex min-h-11 items-center justify-center gap-2 rounded-xl border px-2 text-sm font-bold "+(index===i?"border-cyan-600 bg-cyan-50 ring-1 ring-cyan-600":"border-hair bg-white")}>
       <span className="grid size-6 place-items-center rounded-full border border-black/15" style={{background:swatches[color],color:color==="Blanco"?"black":"white"}}>{index===i?"✓":""}</span>{!compact&&color}
     </button>)}</div>
   </div>}
   <div className="flex flex-wrap items-center justify-between gap-2">
    <span className="text-sm font-semibold">Rollos</span>
    <div className="flex items-center rounded-xl border border-hair bg-white">
     <button type="button" className="size-9 sm:size-11 text-xl" aria-label="Restar rollo" disabled={qty<=1} onClick={()=>set(String(qty-1))}>−</button>
     <input className="w-9 sm:w-12 text-center font-bold" aria-label={"Cantidad de rollos "+name} inputMode="numeric" value={room?input:"0"} disabled={!room} onChange={e=>set(e.target.value.replace(/\D/g,"").slice(0,3))} onBlur={()=>{if(!input)set("1")}}/>
     <button type="button" className="size-9 sm:size-11 text-xl" aria-label="Sumar rollo" disabled={qty>=room} onClick={()=>set(String(qty+1))}>+</button>
    </div>
   </div>
   {roll.amount>0&&valid&&<div aria-live="polite" className="flex flex-wrap justify-between gap-1 text-sm">Valor de los rollos <b>{formatCOP(getPublicPrice(variant?.price,roll.sku)*qty)}</b></div>}
   {existing>0&&<button type="button" onClick={show} className="text-sm font-semibold underline">{existing} en el carrito · Ver</button>}
   {!valid&&<p className="text-sm text-alert">{room?"Elige entre 1 y "+room+" rollos.":"No hay más unidades disponibles de este color."}</p>}
   <button type="button" disabled={!ready||!valid} onClick={()=>{if(roll.amount){
      if(!product||!variant)return;
      cart.addItem(andesItem(product,variant,qty));
      if(counts[id])change(id,-Math.min(qty,counts[id]));
    }else{change(id,qty);show()}
    set("1")}} className="min-h-12 w-full rounded-xl bg-graphite px-3 py-3 font-bold text-white disabled:opacity-50">Agregar al carrito</button>
   <p className="text-xs text-muted">{roll.mode==="andes"?"Se suma al pedido con envío incluido.":"Para consulta por WhatsApp, sin cobro."}</p>
 </div>
}

export function QuoteAdd({sku}:{sku:string}){
 const {edit,show,ready,requests}=useRollCart();
 const max=(requests[sku]?.qty||0)>=999;
 return <div className="space-y-1">
   <button type="button" disabled={!ready} onClick={()=>{if(!max)edit(sku,1);show()}} className="flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-graphite px-2 text-sm font-bold text-white hover:bg-copper disabled:opacity-60">
     {max?"Ver carrito":"Agregar al carrito"}
   </button>
   <p className="text-center text-xs text-muted">Precio por confirmar en WhatsApp</p>
 </div>
}

export function RollLines({close,nine=false}:{close?:()=>void;nine?:boolean}){
 const {counts,change,count:all,nineCount,phone,quotes,requests,edit}=useRollCart();
 const count=nine?nineCount:all-nineCount;
 const pending=nine?[]:quotes.filter(p=>requests[p.sku]);
 if(!count)return null;
 const lines=choices.filter(c=>counts[c.id]&&(c.roll.mode==="andes")===nine);
 const message=["Hola Wired, quiero consultar estos productos:",...pending.map(p=>requests[p.sku].qty+" × "+p.name+" ("+p.sku+")"+(requests[p.sku].note?" · "+requests[p.sku].note:"")),...lines.map(({roll,id,color})=>counts[id]+" × "+roll.name+" · "+color),"¿Me confirman disponibilidad, ficha técnica y precio final?"].join("\n");
 return <section className="my-3 rounded-2xl border border-cyan-200 bg-cyan-50/50 p-3">
  {!nine&&<><h3 className="font-bold">{pending.length?"Productos":"Rollos"} en consulta · {count}</h3>
  <p className="text-xs text-muted">Se consultan por separado. No se suman al cobro ni al mínimo del pedido.</p></>}
  {pending.map(({sku,name,slug,image,price,variants})=>{
    const {qty,note}=requests[sku];
    return <div key={sku} className="space-y-2 border-b border-cyan-100 py-3 text-sm">
      <Link href={"/productos/"+slug} onClick={close} className="flex items-center gap-3">
        {image&&<img src={galleryUrl(image)} alt="" className="size-14 rounded-lg bg-white object-contain"/>}
        <div><b>{name}</b><p>{price>0&&rangePrice(sku)?"Desde "+formatCOP(getPublicPrice(price,sku)):"Precio por confirmar"}</p></div>
      </Link>
      <input aria-label={"Medida o presentación de "+name} placeholder="Medida o presentación (opcional)" maxLength={120} value={note} list={"medidas-"+sku} onChange={e=>edit(sku,0,e.target.value)} className="min-h-11 w-full rounded-lg border bg-white px-2"/>
      <datalist id={"medidas-"+sku}>{variants.map(v=><option key={v.id} value={v.name}/>)}</datalist>
      <div className="flex items-center justify-between">
        <button type="button" className="size-10 rounded-lg border bg-white" aria-label={"Restar "+name} disabled={qty<=1} onClick={()=>edit(sku,-1)}>−</button>
        <b>{qty}</b>
        <button type="button" className="size-10 rounded-lg border bg-white" aria-label={"Sumar "+name} disabled={qty>=999} onClick={()=>edit(sku,1)}>+</button>
        <button type="button" className="grid size-10 place-items-center text-alert" aria-label={"Eliminar "+name} onClick={()=>edit(sku,-qty)}><Trash2 size={17}/></button>
      </div>
    </div>
  })}
  {nine&&<b className="text-sm">Selección anterior · Sin cobrar</b>}
  {lines.map(({roll,id,color,index,max})=><div key={id} className="flex gap-3 border-b border-cyan-100 py-3">
    <Link href={"/productos/"+roll.slug+"?vista="+Math.max(0,index)} onClick={close}><img src={rollImages(roll)[index<0?3:index].url} alt={roll.name+" "+color} className="size-16 shrink-0 rounded-lg object-cover"/></Link>
    <div className="min-w-0 flex-1 text-sm"><p className="font-bold">{roll.amount?"Andes 7 hilos #12 · 100 m · "+color:"Aluminio #12 · "+color}</p>
    <div role="group" aria-label={"Color del rollo "+color} className="my-2 flex flex-wrap gap-1.5">
     {roll.colors.map((label,i)=>{
       const next=keyFor(roll,i);
       const active=i===index;
       return <button type="button" key={label} title={label} aria-label={"Cambiar "+color+" a "+label}
         aria-pressed={active} disabled={!active&&(counts[next]||0)+counts[id]>max}
         className={"grid size-10 place-items-center rounded-full border bg-white disabled:opacity-40 "+(active?"border-cyan-600 ring-2 ring-cyan-400":"border-slate-300")}
         onClick={()=>{if(active)return;change(next,counts[id]);change(id,-counts[id])}}>
         <span className="grid size-7 place-items-center rounded-full border border-black/15 font-bold" style={{background:swatches[label],color:label==="Blanco"?"black":"white"}}>{active?"✓":""}</span>
       </button>
     })}
    </div>
    {nine&&<ConfirmRoll color={color} qty={counts[id]} clear={()=>change(id,-counts[id])}/>}
    <p>{roll.amount?counts[id]+" rollo(s)"+" · Envío incluido":"Precio por confirmar"}</p>
    <div className="mt-2 flex items-center justify-between">
     <button type="button" aria-label={"Restar "+color} className="size-10 rounded-lg border bg-white" disabled={counts[id]<=1} onClick={()=>change(id,-1)}>−</button>
     <b>{counts[id]}</b>
     <button type="button" aria-label={"Sumar "+color} className="size-10 rounded-lg border bg-white" disabled={counts[id]>=max} onClick={()=>change(id,1)}>+</button>
     <button type="button" aria-label={"Eliminar "+roll.name+" "+color} className="grid size-10 place-items-center text-alert" onClick={()=>change(id,-counts[id])}><Trash2 size={17}/></button>
    </div></div>
  </div>)}
  {nine?<p className="mt-2 text-xs font-semibold text-slate-700">Selección anterior sin cobrar. Presiona «Agregar Andes de 7 hilos» para incluirla en el total.</p>:<a className="mt-3 block px-3 py-3 text-center text-sm font-semibold underline text-slate-dark" href={waLink(phone,message)} target="_blank" rel="noreferrer">Consultar {pending.length?"productos":"rollos"} por WhatsApp →</a>}
 </section>
}
type ColorVariant=CartRecommendation["variants"][number];
function andesItem(p:CartRecommendation,v:ColorVariant,qty:number):CartItem{
 return {productId:p.id,variantId:v.id,name:p.name+" · "+v.name,sku:v.sku,qty,price:v.price,unit:p.unit,slug:p.slug,image:v.image||p.image};
}
function ConfirmRoll({color,qty,clear}:{color:string;qty:number;clear:()=>void}){
 const {items,addItem,recommendations,open}=useCart();
 const p=recommendations.find(r=>r.sku===rolls[0].sku);
 const v=p?.variants.find(x=>x.name===color);
 if(!p||!v)return null;
 const fits=qty+(items.find(x=>x.variantId===v.id)?.qty||0)<=v.stock;
 return <button type="button" disabled={!fits} className="my-2 rounded-lg bg-graphite p-2 font-bold text-white" onClick={()=>{addItem(andesItem(p,v,qty),open);clear()}}>{fits?"Agregar Andes de 7 hilos":"Reduce la cantidad"}</button>
}
export function AndesColors({item,index}:{item:CartItem;index:number}){
 const {recommendations,items,changeVariant}=useCart();
 if(!item.sku.startsWith(rolls[0].sku+"-"))return null;
 const p=recommendations.find(r=>r.id===item.productId);
 return <div className="my-2 flex flex-wrap gap-1" role="group" aria-label="Color del cable Andes">
 {p?.variants.map(v=>{
  const current=item.variantId===v.id;
  const taken=items.find(row=>row.variantId===v.id)?.qty||0;
  return <button key={v.id} type="button" aria-label={"Andes "+v.name} title={v.name} aria-pressed={current}
    disabled={!current&&taken+item.qty>v.stock} onClick={()=>{if(!current)changeVariant(index,andesItem(p,v,item.qty))}}
    className={"grid size-10 place-items-center rounded-full border bg-white disabled:opacity-40 "+(current?"ring-2 ring-cyan-500":"border-slate-300")}>
    <span className="grid size-7 place-items-center rounded-full border border-black/15" style={{background:swatches[v.name],color:v.name==="Blanco"?"black":"white"}}>{current?"✓":""}</span>
   </button>
 })}</div>
}
