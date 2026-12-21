"use client";
import Link from "next/link";
import {useEffect,useState} from "react";
import {useCart} from "./CartProvider";
import {formatCOP,getDiscountPricing} from "@/lib/utils";
import {campaignRate,featuredEnd,featuredSkus} from "@/lib/wired-offers";

export function WiredClock(){
  const {recommendations}=useCart();
  const [now,setNow]=useState(0);
  useEffect(()=>{setNow(Date.now()); const t=setInterval(()=>setNow(Date.now()),1000);return ()=>clearInterval(t)},[]);
  const [seconds,setSeconds]=useState(0);
  const [paused,pause]=useState(false);
  useEffect(()=>{
    if(paused)return;
    const timer=setInterval(()=>setSeconds(n=>n+1),1000);
    return ()=>clearInterval(timer);
  },[paused]);
  const picks=featuredSkus.map(sku=>recommendations.find(p=>p.sku===sku&&p.price>0&&campaignRate(sku))).filter(p=>p!=null);
  if(!now||now>=featuredEnd||!picks.length)return null;
  const left=Math.ceil((featuredEnd-now)/1000);
  const pad=(n:number)=>String(Math.floor(n)%60).padStart(2,"0");
  const item=picks[Math.floor(seconds/30)%picks.length]!;
  const offer=getDiscountPricing(item.price,item.sku);
  const units=[
    [String(Math.floor(left/86400)).padStart(2,"0"),"días"],
    [pad((left%86400)/3600),"horas"],[pad(left/60),"min"],[pad(left),"seg"]
  ];
  return <section aria-label="Oferta destacada" className="border-y border-cyan-400/30 bg-[#06141e] text-white" style={{backgroundImage:"radial-gradient(ellipse at 20% 120%,#06394a,transparent 62%)"}}>
    <div className="mx-auto flex max-w-6xl flex-col items-center justify-center gap-2 px-3 py-3 md:flex-row md:gap-7 md:px-6 md:py-4 lg:gap-12">
      <Link href={"/productos/"+item.slug} className="group flex w-full min-w-0 items-center justify-center gap-3 md:w-auto lg:gap-5">
        <strong className="shrink-0 rounded-xl bg-[#44e5ff] px-2.5 py-2 text-[clamp(1.75rem,8vw,2.25rem)] font-black leading-none tracking-tight text-[#04131b] md:px-4 md:py-3 md:text-4xl lg:text-5xl">−{offer.discountPercent}%</strong>
        <span className="min-w-0">
          <span className="block text-base font-bold leading-tight group-hover:underline sm:text-xl lg:text-2xl">{item.name}</span>
          <span className="mt-0.5 flex flex-wrap items-baseline gap-x-2 leading-tight">
            <b className="whitespace-nowrap text-xl text-[#44e5ff] md:text-2xl lg:text-3xl">{item.hasVariants?"Desde ":""}{formatCOP(offer.current)}</b>
            <span className="whitespace-nowrap text-xs font-semibold md:text-sm">Ver oferta →</span>
          </span>
        </span>
      </Link>
      <div className="flex shrink-0 items-center justify-center gap-2 md:gap-4 md:border-l md:border-white/20 md:pl-6">
        <div className="text-center">
          <span className="mb-1 block text-xs font-medium text-slate-100 md:text-sm">Hasta el 31 dic · 11:59 p. m.</span>
          <time dateTime="2026-12-31T23:59:59-05:00" className="flex gap-1.5 md:gap-2">
            {units.map(([value,label])=><span key={label} className="flex w-12 flex-col rounded-lg border border-cyan-300/30 bg-[#0c2937] py-1 md:w-14 lg:w-16">
              <b className="text-2xl font-extrabold leading-none tabular-nums text-[#57ebff] md:text-3xl">{value}</b>
              <span className="mt-0.5 text-[10px] font-semibold uppercase leading-tight tracking-wide text-white md:text-[11px]">{label}</span>
            </span>)}
          </time>
        </div>
        <button type="button" className="flex h-10 w-10 items-center justify-center rounded-full border border-white/30 text-sm hover:bg-white/10" onClick={()=>pause(!paused)} aria-label={paused?"Reanudar destacados":"Pausar destacados"}>{paused?"▶":"Ⅱ"}</button>
      </div>
    </div>
  </section>
}
