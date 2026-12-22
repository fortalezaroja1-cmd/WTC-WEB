"use client";
import {useState} from "react";
import {Gift,Check} from "lucide-react";
import {gifts,rewardFor,limits,cap,minimum,wheel,type Entry} from "@/lib/rewards";
import {formatCOP as cop} from "@/lib/utils";

export function Rewards({amount,lines,choice,choose,available}:{amount:number;lines:Entry[];choice:string;choose:(id:string)=>void;available:string[]}){
 const selected=rewardFor(amount,lines,choice);
 const bonus=rewardFor(amount,lines,"bonus");
 const [turn,setTurn]=useState(0);
 const list=gifts.filter(g=>available.includes(g.id));
 const goal=list.find(g=>amount<g.goal);
 const max=list.at(-1)?.goal||limits[2];
 const next=limits.find(l=>l>amount);
 const heading=!available.length?"Calculando tus beneficios…":goal?"Te faltan "+cop(goal.goal-amount)+" para la "+goal.name.toLowerCase():list.length?"¡Desbloqueaste los tres regalos! Elige uno.":next?"Suma "+cop(next-amount)+" para subir de nivel":"¡Alcanzaste el bono máximo!";
 return <section className="my-3 rounded-2xl p-4" style={{background:"linear-gradient(125deg,#06101e,#082c40)",color:"#f1fcff",border:"1px solid #217291"}}>
 <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest" style={{color:"#72edff"}}><Gift size={16}/> Beneficios Wired</div>
 <p aria-live="polite" className="mt-2 text-base font-bold leading-tight">{heading}</p>
 <div className="my-3 h-2 rounded-full" style={{background:"#284353"}} role="progressbar" aria-label="Avance de compra" aria-valuenow={Math.min(max,amount)} aria-valuemin={0} aria-valuemax={max}>
 <div className="h-full rounded-full transition-all" style={{width:Math.min(100,100*amount/max)+"%",background:"linear-gradient(90deg,#1482ff,#55f8eb)",boxShadow:"0 0 10px #17cef990"}}/></div>
 <div className="grid gap-2">{list.map(g=><button type="button" key={g.id} disabled={amount<g.goal} aria-pressed={selected.gift?.id===g.id} onClick={()=>choose([selected.gift?.id===g.id?"":g.id,selected.discount?"bonus":""].filter(Boolean).join("+"))} className="flex flex-wrap justify-between gap-1 rounded-xl px-2 py-2 text-sm font-bold" style={{background:selected.gift?.id===g.id?"#74edff":"#112f43",color:selected.gift?.id===g.id?"#051323":"#fff",border:"1px solid "+(amount>=g.goal?"#58e7ff":"#375063")}}>{g.name}<span className="block text-xs font-normal">{amount<g.goal?"Desde "+cop(g.goal):selected.gift?.id===g.id?"✓ Redimida · quitar":"Redimir · $0"}</span></button>)}</div>
 {wheel&&<div className="mt-3 flex items-center gap-3">
 <div aria-hidden className="relative shrink-0" style={{width:82,height:82}}>
 <div className="absolute z-10" style={{left:35,top:-4,borderTop:"12px solid white",borderLeft:"6px solid transparent",borderRight:"6px solid transparent"}}/>
 <div className="h-full w-full rounded-full border-2 border-white motion-safe:transition-transform motion-safe:duration-1000" style={{background:"conic-gradient(from -60deg,#0077ac 0 120deg,#2042ac 120deg 240deg,#00645d 240deg)",transform:"rotate("+(turn*720-(selected.discount>0?(bonus.rate-10)*24:0))+"deg)"}}>
 {[10,15,20].map((v,i)=><span key={v} className="absolute text-xs font-bold" style={{top:31,left:23,width:32,textAlign:"center",transform:"rotate("+120*i+"deg) translateY(-22px)"}}>{v}%</span>)}</div></div>
 <div className="flex-1 text-xs"><strong className="text-sm">Ruleta por monto</strong>
 <p className="my-1">{bonus.rate?bonus.rate+"% en 1 × "+bonus.target+" · Ahorras "+cop(bonus.discount):amount>=limits[0]?"Agrega otra unidad de "+cop(minimum)+" o más para activar tu bono":"Desde "+cop(limits[0])+" más un artículo adicional"}</p>
 {bonus.rate>0&&<button type="button" style={{background:"#76eeff",color:"#051323"}} className="rounded-lg px-3 py-2 font-bold" onClick={()=>{if(!selected.discount)setTurn(t=>t+1);choose([selected.gift?.id,selected.discount?"":"bonus"].filter(Boolean).join("+"))}}>{selected.discount?"Quitar bono":"Girar y aplicar "+bonus.rate+"%"}</button>}</div></div>}
 {selected.label&&<div role="status" className="mt-3 flex items-center gap-1 text-sm font-bold" style={{color:"#71ffcf"}}><Check size={16}/>{selected.label}</div>}
 <p className="mt-3 text-xs">Puedes sumar un regalo y un bono. Regalos sujetos a confirmación. {wheel&&<>Bono sobre una unidad adicional desde {cop(minimum)}, máximo {cop(cap)}.</>}</p>
 <details className="mt-2 text-xs"><summary className="cursor-pointer">Metas y condiciones</summary><p className="mt-2">{wheel&&limits.map((l,i)=>(10+i*5)+"% desde "+cop(l)).join(" · ")} {wheel&&"El bono se calcula con el resto del pedido, sin contar la unidad bonificada. Se elige el mayor ahorro."} Las metas se calculan después de descuentos de catálogo, sin flete ni recaudo. Puedes cambiar de regalo. Si bajas de nivel, se recalculan tus beneficios. Hasta el 31 de diciembre de 2026 hora de Bogotá o hasta agotar regalos.</p></details>
 </section>
}
