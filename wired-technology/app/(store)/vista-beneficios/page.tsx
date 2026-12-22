"use client";
import {useState} from "react";
import {Rewards} from "@/components/store/Rewards";
import {gifts,rewardFor} from "@/lib/rewards";
import {formatCOP as cop} from "@/lib/utils";

export default function Preview(){
 const [amount,set]=useState(350000);
 const [id,choose]=useState("");
 const lines=[{name:"Accesorio",price:50000},{name:"Complemento",price:5000}];
 const r=rewardFor(amount,lines,id);
 return <main className="mx-auto max-w-lg px-5 py-8">
 <meta name="robots" content="noindex,nofollow"/>
 <p className="text-xs font-bold uppercase tracking-widest">Simulación · Sin canjes reales</p>
 <h1 className="my-3 text-2xl font-bold">Beneficios del carrito</h1>
 <label className="block">Productos <strong className="float-right">{cop(amount)}</strong>
 <input className="my-3 w-full" style={{accentColor:"#009ac7"}} type="range" min={55000} max={1000000} step={5000} value={amount} onChange={e=>{const v=Number(e.target.value);set(v);choose(rewardFor(v,lines,id).gift?.id||"")}}/></label>
 <p className="text-sm">Ajusta el subtotal para probar las metas. Incluye un accesorio de $50.000.</p>
 <div className="my-3 flex flex-wrap gap-2">{[300000,350000,500000,550000,800000,850000].map(v=><button key={v} type="button" className="rounded-xl border px-3 py-2 text-sm font-bold" onClick={()=>{set(v);choose(rewardFor(v,lines,id).gift?.id||"")}}>{cop(v)}</button>)}</div>
 <Rewards preview amount={amount} lines={lines} choice={r.id} choose={choose} available={gifts.map(g=>g.id)}/>
 <div className="flex justify-between font-bold"><span>Total sin envío ni recaudo</span><span>{cop(r.net)}</span></div>
 </main>
}
