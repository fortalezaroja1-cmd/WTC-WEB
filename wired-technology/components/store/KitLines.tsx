"use client";
import {componentsFor,kitFor,kitCount} from "@/lib/combos";
import {galleryUrl} from "@/lib/gallery-url";
import {useRollCart} from "./RollCart";
import type {CartRecommendation} from "./CartProvider";

export function KitLines({sku,qty,products,parts}:{sku:string;qty:number;products:CartRecommendation[];parts?:ReturnType<typeof componentsFor>}){
 const {quotes}=useRollCart();
 const kit=kitFor(sku);
 if(!kit)return null;
 return <section className="my-3 overflow-hidden rounded-xl border border-cyan-200 bg-white text-graphite">
   <div className="bg-cyan-50 px-3 py-2 text-xs font-bold">{kitCount(sku,qty)} {sku.endsWith("1")?"pares":"unidades"} · {qty} {qty===1?"combo":"combos"}</div>
   <ul aria-label={"Contenido de "+kit.title} className="divide-y divide-hair">
    {(parts??componentsFor(sku,qty)).map((part,i)=>{
      const product=part.sku&&(products.find(p=>p.sku===part.sku)||quotes.find(p=>p.sku===part.sku));
      const src=product&&product.image;
      return <li key={part.id} className="flex items-center gap-2 px-2.5 py-2 text-sm">
        {src?<img loading="lazy" alt="" className="size-10 shrink-0 rounded-lg object-contain" src={galleryUrl(src)}/>:<span className="grid size-10 shrink-0 place-items-center rounded-lg bg-slate-100 font-mono text-xs">{String(i+1).padStart(2,"0")}</span>}
        <span className="flex-1 leading-tight first-letter:uppercase">{part.name}</span>
        <strong className="shrink-0 rounded-md bg-graphite px-2 py-1 text-xs text-neon">× {part.qty}</strong>
      </li>
    })}
   </ul>
   <p className="border-t border-hair px-3 py-2 text-xs text-muted">El precio incluye todas las piezas. La cantidad se ajusta por combo completo.</p>
 </section>
}