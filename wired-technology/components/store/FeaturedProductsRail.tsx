"use client";

import { useRef } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { ProductCard } from "@/components/store/ProductCard";
import type { ColorOption } from "@/components/store/ColorLinks";

type Item = { id: string; slug: string; name: string; sku: string; brand: string; image: string | null; price: number; hasVariants: boolean; unit: string; totalStock: number; variants?: ColorOption[] };

export function FeaturedProductsRail({ products }: { products: Item[] }) {
  const rail = useRef<HTMLDivElement>(null);
  const move = (direction: number) => rail.current?.scrollBy({ left: direction * 320, behavior: "smooth" });
  return <section className="bg-[#f4f5fa] py-14 sm:py-20" aria-labelledby="featured-title">
    <div className="mx-auto max-w-[1320px] px-5">
      <div className="text-center"><p className="text-xs font-bold uppercase tracking-[.14em] text-copper">Para tu casa, obra o negocio</p><h2 id="featured-title" className="mt-2 font-display text-3xl font-extrabold tracking-tight sm:text-5xl">Encuentra lo que necesitas</h2><p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-slate-dark">Productos destacados, precios claros y asesoría para elegir.</p></div>
      <div ref={rail} className="mt-9 flex snap-x snap-mandatory gap-3 overflow-x-auto pb-4 sm:gap-5" tabIndex={0} aria-label="Productos destacados; desliza para ver más">
        {products.map(product => <div key={product.id} className="w-[min(72vw,270px)] shrink-0 snap-start sm:w-[280px]"><ProductCard {...product} /></div>)}
      </div>
      <div className="mt-4 flex items-center justify-center gap-3"><button type="button" onClick={() => move(-1)} aria-label="Productos anteriores" className="flex h-11 w-11 items-center justify-center rounded-full border border-graphite bg-white"><ArrowLeft size={18}/></button><Link href="/productos" className="inline-flex min-h-11 items-center gap-2 rounded-full border border-graphite px-5 text-sm font-bold hover:bg-graphite hover:text-white">Ver todo el catálogo <ArrowRight size={16}/></Link><button type="button" onClick={() => move(1)} aria-label="Más productos" className="flex h-11 w-11 items-center justify-center rounded-full border border-graphite bg-white"><ArrowRight size={18}/></button></div>
    </div>
  </section>;
}
