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
  return <div className="bg-[#06141e] text-white">
    <div className="mx-auto flex max-w-6xl items-center justify-center gap-3 px-4 py-2 text-xs sm:gap-6 sm:text-sm">
      <Link href={"/productos/"+item.slug} className="min-w-0 hover:underline">
        <strong className="text-[#44e5ff]">−{offer.discountPercent}% · </strong>{item.name} <b className="whitespace-nowrap">{item.hasVariants?"Desde ":""}{formatCOP(offer.current)} →</b>
      </Link>
      <div className="shrink-0 text-center leading-tight">
        <span className="block text-[10px] text-slate-200">Hasta el 31 dic · 11:59 p. m.</span>
        <time dateTime="2026-12-31T23:59:59-05:00" className="font-mono text-base font-bold tabular-nums text-[#44e5ff]">{Math.floor(left/86400)}d {pad((left%86400)/3600)}:{pad(left/60)}:{pad(left)}</time>
      </div>
      <button type="button" className="p-1" onClick={()=>pause(!paused)} aria-label={paused?"Reanudar destacados":"Pausar destacados"}>{paused?"▶":"Ⅱ"}</button>
    </div>
  </div>
}