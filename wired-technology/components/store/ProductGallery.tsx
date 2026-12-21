"use client";

import { brandLight } from "@/lib/brand-light";
import { galleryUrl } from "@/lib/gallery-url";
import Image from "next/image";
import { useRef, useState } from "react";
import Link from "next/link";
import { ChevronLeft,ChevronRight,Package } from "lucide-react";

type GalleryImage = {
  url: string;
  alt?: string | null;
};

export function completeGallery(slug:string,urls:string[]){
  const distinct=Array.from(new Set(urls.filter(Boolean)));
  for(let i=distinct.length;i<5;i++)distinct.push("/api/ficha/"+slug+"/"+i);
  return distinct;
}

export function CatalogGallery({slug,urls,name,current,onView}:{current?:number;onView?:(n:number)=>void;slug:string;urls:string[];name:string}){
 const views=completeGallery(slug,urls);
 const [local,setLocal]=useState(0);const index=current??local;const set=(n:number)=>{setLocal(n);onView?.(n)};
 const pos=index%views.length;
 const touch=useRef<number|null>(null);
 return <div className="absolute inset-0" onTouchStart={e=>touch.current=e.touches[0].clientX} onTouchEnd={e=>{
   if(touch.current===null)return;
   const d=e.changedTouches[0].clientX-touch.current;touch.current=null;
   if(Math.abs(d)>45)set((pos+views.length+(d<0?1:-1))%views.length)
 }}>
   <Link href={"/productos/"+slug+(onView?"?vista="+pos:"")} aria-label={"Ver "+name} className="absolute inset-0"><Image unoptimized src={galleryUrl(views[pos])} alt={name+" · "+(pos+1)} fill className="object-contain"/></Link>
   {[-1,1].map(dir=><button key={dir} type="button" aria-label={(dir<0?"Imagen anterior de ":"Imagen siguiente de ")+name} className={"absolute top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-graphite shadow-sm transition hover:bg-neon "+(dir<0?"left-1":"right-1")} onClick={()=>set((pos+dir+views.length)%views.length)}>{dir<0?<ChevronLeft size={18}/>:<ChevronRight size={18}/>}</button>)}
   <span className="pointer-events-none absolute bottom-2 right-2 rounded-full bg-graphite/85 px-2 py-1 text-[11px] font-semibold text-white">{pos+1} / {views.length}</span>
 </div>
}
export function ProductGallery({ images:source,slug,productName, brand="",current,onView }: { current?:number;onView?:(n:number)=>void;slug?:string; brand?:string; images: GalleryImage[]; productName: string }) {
  const images=slug?completeGallery(slug,source.map(i=>i.url)).map((url,i)=>({url,alt:source.find(s=>s.url===url)?.alt||productName+" · Vista "+(i+1)})):source;
  const [localIndex,setLocal]=useState(0); const activeIndex=current??localIndex;const setActiveIndex=(n:number)=>{setLocal(n);onView?.(n)};
  const start = useRef<number|null>(null);
  const active = images[activeIndex];

  return (
    <div className="grid gap-3 md:grid-cols-[76px_minmax(0,1fr)] md:gap-4">
      {images.length > 1 && (
        <div className="order-2 flex gap-2 overflow-x-auto pb-1 md:order-1 md:max-h-[610px] md:flex-col md:overflow-y-auto md:pr-1">
          {images.map((image, index) => (
            <button
              type="button"
              key={`${image.url}-${index}`}
              onClick={() => setActiveIndex(index)}
              className={`relative aspect-square w-[calc((100%_-_2rem)/5)] max-w-[68px] md:max-w-none shrink-0 overflow-hidden rounded-lg border bg-white transition-all md:w-full ${
                index === activeIndex ? "border-copper ring-2 ring-copper/20" : "border-hair hover:border-copper/60"
              }`}
              aria-label={`Ver imagen ${index + 1} de ${productName}`}
            >
              <Image
                src={galleryUrl(image.url)} unoptimized={image.url.startsWith("/api/")}
                alt={image.alt || `${productName} ${index + 1}`}
                fill
                className="object-contain"
                sizes="76px"
              />
            </button>
          ))}
        </div>
      )}

      <div style={brandLight(brand)} onTouchStart={e=>{start.current=e.touches[0].clientX}} onTouchEnd={e=>{if(start.current===null||images.length<2)return;const dx=e.changedTouches[0].clientX-start.current;if(Math.abs(dx)>48)setActiveIndex((activeIndex+images.length+(dx<0?1:-1))%images.length);start.current=null}} className={`${images.length > 1 ? "order-1 md:order-2" : "md:col-span-2"} relative flex aspect-square max-w-[610px] mx-auto w-full items-center justify-center overflow-hidden rounded-2xl border border-hair bg-white shadow-sm`}>
        {active ? (
          <Image
            src={galleryUrl(active.url)} unoptimized={active.url.startsWith("/api/")}
            alt={active.alt || productName}
            fill
            priority
            className={active.url.startsWith("/api/")?"object-contain":"object-contain p-2 sm:p-4"}
            sizes="(max-width:768px) 100vw, 50vw"
          />
        ) : (
          <div className="flex flex-col items-center gap-3 text-copper/70">
            <Package size={150} strokeWidth={0.8} />
            <span className="font-mono text-xs font-semibold uppercase tracking-wide">Imagen en preparación</span>
          </div>
        )}
        {images.length>1&&[-1,1].map(dir=><button key={dir} type="button" aria-label={dir<0?"Anterior":"Siguiente"} className={"absolute top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-graphite shadow-md "+(dir<0?"left-2":"right-2")} onClick={()=>setActiveIndex((activeIndex+dir+images.length)%images.length)}>{dir<0?<ChevronLeft/>:<ChevronRight/>}</button>)}
        <span className="absolute bottom-3 left-3 rounded-full border border-hair bg-white/95 px-3 py-1.5 text-[11px] font-semibold text-slate-dark shadow-sm">
          {activeIndex + 1} / {images.length} · {active?.url.startsWith("/api/")?"Imagen de referencia":"Vista del producto"}
        </span>
      </div>
    </div>
  );
}
