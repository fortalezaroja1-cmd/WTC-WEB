"use client";
import Link from "next/link";
import {useEffect,useState} from "react";
import {useCart} from "./CartProvider";
import {formatCOP,getDiscountPricing} from "@/lib/utils";
import {campaignRate} from "@/lib/wired-offers";

export function WiredClock(){
  const {recommendations}=useCart();
  const [seconds,setSeconds]=useState(0);
  const [paused,pause]=useState(false);
  useEffect(()=>{
    if(paused)return;
    const timer=setInterval(()=>setSeconds(n=>n+1),1000);
    return ()=>clearInterval(timer);
  },[paused]);
  const picks=["WT-FP-0004","WT-FP-0383","WT-FP-0168","WT-FP-0006","WT-FP-0267"].map(sku=>recommendations.find(p=>p.sku===sku&&p.price>0&&campaignRate(sku))).filter(p=>p!=null);
  if(picks.length<2)return null;
  const item=picks[Math.floor(seconds/30)%picks.length]!;
  const offer=getDiscountPricing(item.price,item.sku);
  return <div className="bg-[#06141e] text-white">
    <div className="mx-auto flex max-w-6xl items-center justify-center gap-3 px-4 py-2 text-xs sm:gap-6 sm:text-sm">
      <Link href={"/productos/"+item.slug} className="min-w-0 hover:underline">
        <strong className="text-[#44e5ff]">−{offer.discountPercent}% · </strong>{item.name} <b className="whitespace-nowrap">{item.hasVariants?"Desde ":""}{formatCOP(offer.current)} →</b>
      </Link>
      <button type="button" onClick={()=>pause(!paused)} aria-label={paused?"Reanudar destacados":"Pausar destacados"} className="shrink-0 text-center leading-tight">
        <span className="block text-[10px] text-slate-200">{paused?"En pausa":"Siguiente en"}</span>
        <b className="font-mono text-base tabular-nums text-[#44e5ff]">00:{String(30-seconds%30).padStart(2,"0")} {paused?"▶":"Ⅱ"}</b>
      </button>
    </div>
  </div>
}