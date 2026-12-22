"use client";
import {FREE_FROM} from "@/lib/shipping-zones";
import {Truck} from "lucide-react";
import {Arcade} from "./Arcade";
import {Gift,Check,LockKeyhole} from "lucide-react";
import {gifts,rewardFor,limits,cap,minimum,wheel,type Entry} from "@/lib/rewards";
import {formatCOP as cop} from "@/lib/utils";

export function Rewards({amount,lines,choice,choose,available,award,preview=false,shippingIncluded=false}:{shippingIncluded?:boolean;award?:(s:string)=>void;preview?:boolean;amount:number;lines:Entry[];choice:string;choose:(id:string)=>void;available:string[]}){
 const selected=rewardFor(amount,lines,choice);
 const bonus=rewardFor(amount,lines,"bonus");

 const list=gifts.filter(g=>available.includes(g.id));
 const goal=list.find(g=>amount<g.goal);
 const max=list.at(-1)?.goal||limits[2];
 const photos:Record<string,string>={duplex:"WT-EXT-DUP-V3",enc:"WT-EXT-ENC-V3",multi:"WT-MULTI"};
 const i=goal?list.indexOf(goal):list.length;
 const prev=list[i-1]?.goal||0;
 const progress=goal?(i+(amount-prev)/(goal.goal-prev))*100/list.length:100;
 const next=limits.find(l=>l>amount);
 const heading=!available.length?"Calculando tus beneficios…":goal?"Te faltan "+cop(goal.goal-amount)+" para la "+goal.name.toLowerCase():list.length?"¡Desbloqueaste los tres regalos! Elige uno.":next?"Suma "+cop(next-amount)+" para subir de nivel":"¡Alcanzaste el bono máximo!";
 return <section className="my-3 rounded-2xl p-3 sm:p-4" style={{background:"linear-gradient(125deg,#06101e,#082c40)",color:"#f1fcff",border:"1px solid #15d9ff",boxShadow:"0 4px 20px #00bbff26"}}>
 <div aria-live="polite" className="mb-3 flex items-center gap-3 rounded-xl px-3 py-2.5" style={{background:"#77f4ff",color:"#051727"}}>
 <Truck size={25} className="shrink-0"/><div className="flex-1"><p className="text-sm font-black">{shippingIncluded||selected.net>=FREE_FROM?"¡Envío gratis!":"Te faltan "+cop(FREE_FROM-selected.net)+" para el envío gratis"}</p>
 {!shippingIncluded&&<div className="mt-1.5 h-1.5 overflow-hidden rounded-full" style={{background:"#41c2db"}}><div className="h-full rounded-full transition-all" style={{background:"#041e39",width:Math.min(100,selected.net*100/FREE_FROM)+"%"}}/></div>}
 {!shippingIncluded&&selected.net<FREE_FROM&&<p className="mt-1 text-xs">Meta {cop(FREE_FROM)} después de descuentos</p>}
 {!shippingIncluded&&amount>=FREE_FROM&&bonus.net<FREE_FROM&&<p className="mt-1 text-xs font-semibold">Con el bono quedas por debajo de la meta de envío gratis. Revisa el total antes de pagar.</p>}</div></div>
 <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest" style={{color:"#72edff"}}><Gift size={16}/> Beneficios Wired</div>
 <p aria-live="polite" className="mt-2 text-lg font-bold leading-tight">{heading}</p>
 <div className="my-3 h-3 rounded-full" style={{background:"#284353"}} role="progressbar" aria-label="Avance de compra" aria-valuenow={Math.min(max,amount)} aria-valuemin={0} aria-valuemax={max}>
 <div className="h-full rounded-full transition-all" style={{width:progress+"%",background:"linear-gradient(90deg,#1482ff,#55f8eb)",boxShadow:"0 0 10px #17cef990"}}/></div>
 <div className="grid grid-cols-3 gap-1.5">{list.map((g,n)=>{
 const ready=amount>=g.goal,chosen=selected.gift?.id===g.id;
 return <button key={g.id} type="button" aria-pressed={chosen} disabled={!ready} aria-label={g.name+" · "+(chosen?"Quitar regalo":ready?"Redimir":"Desde "+cop(g.goal))} onClick={()=>choose([chosen?"":g.id,selected.discount?"bonus":""].filter(Boolean).join("+"))}
 className="flex min-w-0 flex-col overflow-hidden rounded-xl text-center" style={{border:"1px solid "+(ready?"#72ffea":goal===g?"#49cdff":"#416682"),background:chosen?"#004853":"#0c2339",opacity:1}}>
 <span className="relative block w-full bg-white">
 <img alt={g.name} src={"https://klfomayggscumxevsfgp.supabase.co/storage/v1/object/public/products/"+photos[g.id]+"/01-hero.jpg"} className="mx-auto w-full object-contain" style={{height:"clamp(78px,22vw,116px)"}}/>
 <span className="absolute left-1 top-1 grid size-5 place-items-center rounded-full" style={{background:"#031726",color:"#73faff"}}>{ready?<Check size={14}/>:<LockKeyhole size={11}/>}</span>
 <b className="absolute inset-x-0 bottom-0 py-0.5 text-xs" style={{background:"#031726e8",color:"#fff"}}>{cop(g.goal)}</b></span>
 <span className="my-auto w-full py-1.5 text-xs font-bold leading-tight" style={{color:"white",overflowWrap:"anywhere"}}>{g.name}</span>
 <span className="block w-full py-1.5 text-xs font-bold" style={{color:ready?"#061124":"#b4ebff",background:ready?"#74f4ef":"#163953"}}>{chosen?"✓ Quitar":ready?"Redimir":"Nivel "+(n+1)}</span></button>
 })}</div>
 {wheel&&<div className="mt-3 rounded-xl p-3" style={{background:"#031326"}}>
 <p className="mb-2 text-sm font-bold" style={{color:"#80f6ff"}}>{bonus.rate?"Reto desbloqueado · "+bonus.rate+"%":"Juega por un bono adicional"}</p>
 <p className="mb-2 text-xs">{bonus.rate?"Si ganas, ahorras "+cop(bonus.discount)+" en 1 × "+bonus.target:amount>=limits[0]?"Suma una unidad adicional de "+cop(minimum)+" o más para jugar.":"Desde "+cop(limits[0])+" más una unidad de "+cop(minimum)+" o más. Elige ruleta o triqui."}</p>
 {bonus.rate>0&&<Arcade key={bonus.rate} rate={bonus.rate} preview={preview} won={!!selected.discount} remove={()=>choose(selected.gift?.id||"")} award={proof=>{award?.(proof);choose([selected.gift?.id,"bonus"].filter(Boolean).join("+"))}}/>}
 </div>}
  {selected.label&&<div role="status" className="mt-3 flex items-center gap-1 text-sm font-bold" style={{color:"#71ffcf"}}><Check size={16}/>{selected.label}</div>}
 <p className="mt-3 text-xs">Puedes sumar un regalo y un bono. {wheel&&<>Bono sobre una unidad adicional desde {cop(minimum)}, máximo {cop(cap)}.</>}</p>
 <details className="mt-2 text-xs"><summary className="cursor-pointer">Metas y condiciones</summary><p className="mt-2">{wheel&&limits.map((l,i)=>(10+i*5)+"% desde "+cop(l)).join(" · ")} {wheel&&"Solo hay bono si ganas. Si cambia el porcentaje debes volver a jugar. Tienes una hora para registrar el pedido. El bono se calcula con el resto del pedido, sin contar la unidad bonificada. Se elige el mayor ahorro."} Las metas se calculan después de descuentos de catálogo, sin flete ni recaudo. Puedes cambiar de regalo. Si bajas de nivel, se recalculan tus beneficios. Hasta el 31 de diciembre de 2026 hora de Bogotá o hasta agotar regalos.</p></details>
 </section>
}
