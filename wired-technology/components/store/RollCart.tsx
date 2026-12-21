"use client";

import {createContext,useContext,useEffect,useState,type ReactNode} from "react";
import Link from "next/link";
import {Trash2} from "lucide-react";
import {rolls,rollImages,type Roll} from "@/lib/rolls";
import {formatCOP,waLink} from "@/lib/utils";

const swatches:Record<string,string>={Verde:"#087847",Blanco:"#fff",Negro:"#141414",Rojo:"#dc2626"};
const storageKey="wired_roll_queries_v1";
const keyFor=(roll:Roll,index:number)=>roll.sku+"-"+(roll.mode==="aluminio"&&index>=0?roll.colors[index]:Math.max(0,index));
const choices=rolls.flatMap(roll=>(roll.mode==="aluminio"?[...roll.colors,"Sin elegir"]:roll.colors).map((color,i)=>{
  const index=i<roll.colors.length?i:-1;
  return {
  roll,color,index,id:keyFor(roll,index),max:roll.amount?80:999
}}));
type Counts=Record<string,number>;
type State={counts:Counts;count:number;ready:boolean;change:(id:string,n:number)=>void;show:()=>void;phone:string};
const Context=createContext<State|null>(null);
export function useRollCart(){
 const state=useContext(Context);
 if(!state)throw new Error("Carrito de consultas no disponible");
 return state;
}
export function RollProvider({children,show,phone}:{children:ReactNode;show:()=>void;phone:string}){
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
 return <Context.Provider value={{ready,counts,change,show,phone,count:Object.values(counts).reduce((s,n)=>s+n,0)}}>{children}</Context.Provider>;
}

export function RollPicker({roll,index,onView,compact=false}:{roll:Roll;index:number;onView:(index:number)=>void;compact?:boolean}){
 const {counts,change,show,ready}=useRollCart();
 const id=keyFor(roll,index);
 const [input,set]=useState("1");
 const existing=counts[id]||0;
 const room=(roll.amount?80:999)-existing;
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
   {roll.amount>0&&valid&&<div aria-live="polite" className="flex flex-wrap justify-between gap-1 text-sm">Estimado <b>{formatCOP(roll.amount*qty)}</b></div>}
   {existing>0&&<button type="button" onClick={show} className="text-sm font-semibold underline">{existing} en el carrito · Ver</button>}
   {!valid&&<p className="text-sm text-alert">{room?"Elige entre 1 y "+room+" rollos.":"Ya agregaste el máximo."}</p>}
   <button type="button" disabled={!ready||!valid} onClick={()=>{change(id,qty);set("1");show()}} className="min-h-12 w-full rounded-xl bg-graphite px-3 py-3 font-bold text-white disabled:opacity-50">Agregar al carrito</button>
   <p className="text-xs text-muted">Para consulta por WhatsApp, sin cobro.</p>
 </div>
}

export function RollLines({close}:{close?:()=>void}){
 const {counts,change,count,phone}=useRollCart();
 if(!count)return null;
 const lines=choices.filter(c=>counts[c.id]);
 const message=["Hola Wired, quiero consultar estos rollos:",...lines.map(({roll,id,color})=>counts[id]+" × "+roll.name+" · "+color),"¿Me confirman disponibilidad, ficha técnica y precio final?"].join("\n");
 return <section className="my-3 rounded-2xl border border-cyan-200 bg-cyan-50/50 p-3">
  <h3 className="font-bold">Rollos en consulta · {count}</h3>
  <p className="text-xs text-muted">Se consultan por separado. No se suman al cobro ni al mínimo del pedido.</p>
  {lines.map(({roll,id,color,index,max})=><div key={id} className="flex gap-3 border-b border-cyan-100 py-3">
    <Link href={"/productos/"+roll.slug+"?vista="+Math.max(0,index)} onClick={close}><img src={rollImages(roll)[index<0?3:index].url} alt={roll.name+" "+color} className="size-16 shrink-0 rounded-lg object-cover"/></Link>
    <div className="min-w-0 flex-1 text-sm"><p className="font-bold">{roll.amount?"9 hilos #12 · "+color:"Aluminio #12 · "+color}</p>
    {roll.colors.length>0&&<select className="my-1 min-h-10 rounded-lg border bg-white px-2" aria-label={"Cambiar color "+color+" de "+roll.name} value={index} onChange={e=>{
       const next=keyFor(roll,Number(e.target.value));
       if(next===id||(counts[next]||0)+counts[id]>max)return;
       change(next,counts[id]);change(id,-counts[id]);
     }}>{index<0&&<option value={-1} disabled>Elegir color</option>}{roll.colors.map((label,i)=><option key={label} value={i} disabled={i!==index&&(counts[keyFor(roll,i)]||0)+counts[id]>max}>{label}</option>)}</select>}
    <p>{roll.amount?formatCOP(counts[id]*roll.amount)+" estimado":"Precio por confirmar"}</p>
    <div className="mt-2 flex items-center justify-between">
     <button type="button" aria-label={"Restar "+color} className="size-10 rounded-lg border bg-white" disabled={counts[id]<=1} onClick={()=>change(id,-1)}>−</button>
     <b>{counts[id]}</b>
     <button type="button" aria-label={"Sumar "+color} className="size-10 rounded-lg border bg-white" disabled={counts[id]>=max} onClick={()=>change(id,1)}>+</button>
     <button type="button" aria-label={"Eliminar "+roll.name+" "+color} className="grid size-10 place-items-center text-alert" onClick={()=>change(id,-counts[id])}><Trash2 size={17}/></button>
    </div></div>
  </div>)}
  <a className="mt-3 block rounded-xl bg-graphite px-3 py-3 text-center text-sm font-bold text-neon" href={waLink(phone,message)} target="_blank" rel="noreferrer">Consultar rollos por WhatsApp →</a>
 </section>
}