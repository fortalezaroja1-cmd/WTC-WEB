"use client";
import {FREE_FROM} from "@/lib/shipping-zones";
import {OrderProgress} from "./OrderProgress";
import {Arcade} from "./Arcade";
import {Check,LockKeyhole} from "lucide-react";
import {gifts,rewardFor,limits,cap,minimum,wheel,type Entry} from "@/lib/rewards";
import {formatCOP as cop} from "@/lib/utils";

export function Rewards({amount,lines,choice,choose,available,award,preview=false,shippingIncluded=false}:{shippingIncluded?:boolean;award?:(s:string)=>void;preview?:boolean;amount:number;lines:Entry[];choice:string;choose:(id:string)=>void;available:string[]}){
 const selected=rewardFor(amount,lines,choice);
 const bonus=rewardFor(amount,lines,"bonus");

 const list=gifts.filter(g=>available.includes(g.id));
 const goal=list.find(g=>amount<g.goal);


 return <section className="my-3 rounded-2xl p-3 sm:p-4" style={{background:"linear-gradient(125deg,#06101e,#082c40)",color:"#f1fcff",border:"1px solid #15d9ff",boxShadow:"0 4px 20px #00bbff26"}}>
 <OrderProgress net={selected.net} amount={amount} included={shippingIncluded} showGifts available={available}/>
 {!shippingIncluded&&amount>=FREE_FROM&&bonus.net<FREE_FROM&&<p className="my-2 text-xs">Con el bono quedas por debajo de la meta de envío gratis. Revisa el total antes de pagar.</p>}
 <p className="my-2 text-sm font-bold">{list.length?amount>=list[0].goal?"Elige un regalo por pedido":"Regalos por monto de compra":"Sin regalos disponibles"}</p>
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

const photos:Record<string,string>={duplex:"WT-EXT-DUP-V3",enc:"WT-EXT-ENC-V3",multi:"WT-MULTI"};

export function GiftChoices({amount,available,selected,choose}:{
 amount:number;available:string[];selected?:string;choose:(id:string)=>void
}){
 const eligible=gifts.some(g=>available.includes(g.id)&&amount>=g.goal);
 return <section aria-label="Bonificaciones del pedido" className="mt-3 rounded-xl bg-[#061727] p-3 text-white">
  <div className="flex items-center justify-between gap-2">
   <b className="text-sm text-[#77f4ff]">Regalos Wired</b>
   <span className="text-xs">1 por pedido</span>
  </div>
  <p className="mb-2 mt-1 text-xs">{selected?"Puedes cambiar tu regalo antes de pagar.":eligible?"¡Ya puedes elegir tu regalo!":"Suma productos para desbloquear un regalo."}</p>
  <div className="grid gap-1.5">
   {gifts.map(g=>{
    const chosen=selected===g.id;
    const inStock=available.includes(g.id);
    const ready=inStock&&amount>=g.goal;
    const status=chosen?"✓ Incluido":!inStock?"No disponible":ready?selected?"Cambiar":"Elegir":"Faltan "+cop(g.goal-amount);
    return <button key={g.id} type="button" aria-pressed={chosen} disabled={!ready}
     aria-label={g.name+" · "+(chosen?"Quitar del pedido":status)}
     onClick={()=>choose(chosen?"":g.id)}
     className="flex w-full items-center gap-2 rounded-lg border p-1.5 text-left disabled:opacity-100"
     style={{background:chosen?"#d7fffa":"#102b40",borderColor:chosen?"#57f7e6":"#27485e",color:chosen?"#003832":"white"}}>
     <img alt="" width="44" height="44" className="size-11 shrink-0 rounded-md bg-white object-contain"
      src={"https://klfomayggscumxevsfgp.supabase.co/storage/v1/object/public/products/"+photos[g.id]+"/01-hero.jpg"}/>
     <span className="min-w-0 flex-1 text-xs"><b className="block break-words">{g.name}</b>
      <span className="block text-[11px]">Desde {cop(g.goal)}</span></span>
     <span className="max-w-[32%] text-right text-xs font-bold" style={{color:chosen?"#00685f":ready?"#79faff":"#c4ddea"}}>{status}</span>
    </button>
   })}
  </div>
 </section>
}
