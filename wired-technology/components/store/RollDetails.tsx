"use client";
import {useState,Suspense} from "react";
import {useSearchParams} from "next/navigation";
import {CustomerReviews} from "./CustomerReviews";
import {StoreRating} from "./StoreRating";
import {RollPicker} from "./RollCart";
import Link from "next/link";
import {rollImages,type Roll} from "@/lib/rolls";
import {ProductGallery} from "./ProductGallery";
import {formatCOP} from "@/lib/utils";
export function RollDetails({roll}:{roll:Roll}){
 return <Suspense fallback={<p className="p-6">{roll.name}</p>}><RollSelection roll={roll}/></Suspense>
}
function RollSelection({roll}:{roll:Roll}){
 const n=Number(useSearchParams().get("vista"));
 const initial=Number.isInteger(n)&&n>=0&&n<=4?n:0;
 return <RollView key={roll.slug+initial} roll={roll} initial={initial}/>
}
function RollView({roll,initial}:{roll:Roll;initial:number}){
 const [view,set]=useState(initial);
 const [color,pick]=useState(initial<roll.colors.length?initial:0);
 function choose(i:number){set(i);if(i<roll.colors.length)pick(i)}
 return <div className="mx-auto max-w-[1320px] px-4 py-6 sm:px-8">
   <Link className="font-semibold text-copper" href="/categorias/cables-y-alambres">← Cables y Alambres</Link>
   <div className="mt-6 grid items-start gap-7 lg:grid-cols-[1.25fr_1fr]">
     <ProductGallery current={view} onView={choose} images={rollImages(roll)} productName={roll.name}/>
     <div className="space-y-3 lg:pt-6">
       <h1 className="font-display text-xl font-bold sm:text-4xl">{roll.name}</h1>
       <a href="#opiniones" className="inline-block underline underline-offset-4"><StoreRating /></a>
       <strong className="block text-xl sm:text-3xl text-[#006584]">{roll.amount?formatCOP(roll.prices?.[roll.colors[color]]??roll.amount)+" por rollo":"Consultar precio"}</strong>
       <p className="text-sm">Envío incluido · Imágenes ilustrativas</p>
       <RollPicker roll={roll} index={color} onView={choose}/>
       <p className="rounded-xl bg-slate-100 p-3 text-sm">{roll.amount?roll.description:"Metraje y disponibilidad por confirmar."}</p>
       {roll.info?.map((s,i)=><p key={i} className="text-sm"><b>{s.key}</b> · {s.value}</p>)}
     </div>
   </div>
   <CustomerReviews context={roll.name+" rollo"}/>
 </div>
}