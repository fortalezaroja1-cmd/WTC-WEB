"use client";
import {Truck, Gift} from "lucide-react";
import {FREE_FROM} from "@/lib/shipping-zones";
import {gifts} from "@/lib/rewards";
import {formatCOP as cop} from "@/lib/utils";

export function OrderProgress({amount,net,included,showGifts,available}:{
 amount:number;net:number;included:boolean;showGifts:boolean;available?:string[]
}){
 const list=available?gifts.filter(g=>available.includes(g.id)):gifts;
 const next=list.find(g=>amount<g.goal);
 const max=list.at(-1)?.goal||1;
 const free=included||net>=FREE_FROM;
 const meter=(label:string,value:number,limit:number,marks:number[]=[])=>(
  <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={limit} aria-valuenow={Math.min(limit,value)}
    className="relative mt-2 h-3 overflow-hidden rounded-full" style={{background:"#25415a"}}>
   <div className="h-full rounded-full transition-all duration-300" style={{width:Math.min(100,value*100/limit)+"%",background:"linear-gradient(90deg,#008cff,#65fff1)"}}/>
   {marks.map(x=><span key={x} className="absolute inset-y-0 w-0.5 bg-white" style={{left:x*100/limit+"%"}}/>)}
  </div>);
 return <div aria-live="polite" className="space-y-4 rounded-xl p-3 text-sm" style={{background:"#041727",color:"#f6ffff"}}>
  <div>
   <div className="flex items-center justify-between gap-2 font-bold" style={{color:"#76f5ff"}}><span className="flex items-center gap-2"><Truck size={18}/>Envío gratis</span><span>{free?"✓ Gratis":cop(FREE_FROM)}</span></div>
   {meter("Envío gratis",free?FREE_FROM:net,FREE_FROM)}
   <p className="mt-1.5 text-xs">{free?included?"Incluido en esta selección.":"¡Llegaste a "+cop(FREE_FROM)+" después de descuentos!":<>Faltan <b>{cop(FREE_FROM-net)}</b> con descuentos aplicados.</>}</p>
  </div>
  {showGifts&&list.length>0&&<div>
   <div className="flex items-center justify-between gap-2 font-bold" style={{color:"#76f5ff"}}><span className="flex items-center gap-2"><Gift size={18}/>Tu regalo</span><span>{list.filter(g=>amount>=g.goal).length} de {list.length}</span></div>
   {meter("Regalos desbloqueados",amount,max,list.slice(0,-1).map(g=>g.goal))}
   <p className="mt-1.5 text-xs">{next?<>Faltan <b>{cop(next.goal-amount)}</b> para la {next.name.toLowerCase()}.</>:"Desbloqueaste todos los regalos. Elige uno en el carrito."}</p>
   {!available&&<p className="mt-1 text-xs">Dúplex $300.000 · Encauchetada $500.000 · Multitoma $800.000</p>}
  </div>}
 </div>
}
