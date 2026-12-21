"use client";

import { brandLight } from "@/lib/brand-light";
import { galleryUrl } from "@/lib/gallery-url";
import Image from "next/image";
import { useRef, useState } from "react";
import { Package } from "lucide-react";

type GalleryImage = {
  url: string;
  alt?: string | null;
};

export function ProductGallery({ images, productName, brand="" }: { brand?:string; images: GalleryImage[]; productName: string }) {
  const [activeIndex, setActiveIndex] = useState(0);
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
              className={`relative aspect-square w-[68px] shrink-0 overflow-hidden rounded-lg border bg-white transition-all md:w-full ${
                index === activeIndex ? "border-copper ring-2 ring-copper/20" : "border-hair hover:border-copper/60"
              }`}
              aria-label={`Ver imagen ${index + 1} de ${productName}`}
            >
              <Image
                src={galleryUrl(image.url)} unoptimized={image.url.startsWith("/api/galeria/")}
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
            src={galleryUrl(active.url)} unoptimized={active.url.startsWith("/api/galeria/")}
            alt={active.alt || productName}
            fill
            priority
            className={active.url.startsWith("/api/galeria/")?"object-contain":"object-contain p-2 sm:p-4"}
            sizes="(max-width:768px) 100vw, 50vw"
          />
        ) : (
          <div className="flex flex-col items-center gap-3 text-copper/70">
            <Package size={150} strokeWidth={0.8} />
            <span className="font-mono text-xs font-semibold uppercase tracking-wide">Imagen en preparación</span>
          </div>
        )}
        <span className="absolute bottom-3 left-3 rounded-full border border-hair bg-white/95 px-3 py-1.5 text-[11px] font-semibold text-slate-dark shadow-sm">
          {activeIndex + 1} / {images.length} · {active?.url.startsWith("/api/galeria/")?"Imagen de referencia":"Vista del producto"}
        </span>
      </div>
    </div>
  );
}
