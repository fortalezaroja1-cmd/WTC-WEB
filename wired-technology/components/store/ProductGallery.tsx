"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { Package } from "lucide-react";
import { useProductSelection } from "./ProductSelection";

type GalleryImage = {
  url: string;
  alt?: string | null;
};

export function ProductGallery({ images, productName }: { images: GalleryImage[]; productName: string }) {
  const { selected } = useProductSelection();
  const selectedImage = selected?.image ? { url: selected.image, alt: `${productName} · ${selected.name}` } : null;
  const galleryImages = selectedImage && !images.some((image) => image.url === selectedImage.url)
    ? [selectedImage, ...images] : images;
  const [activeUrl, setActiveUrl] = useState(selectedImage?.url || images[0]?.url || null);
  useEffect(() => {
    setActiveUrl(selected?.image || images[0]?.url || null);
  }, [selected?.id, selected?.image, images]);
  const active = galleryImages.find((image) => image.url === activeUrl);

  return (
    <div className="grid gap-3 md:grid-cols-[76px_minmax(0,1fr)] md:gap-4">
      {galleryImages.length > 1 && (
        <div className="order-2 flex gap-2 overflow-x-auto pb-1 md:order-1 md:max-h-[610px] md:flex-col md:overflow-y-auto md:pr-1">
          {galleryImages.map((image, index) => (
            <button
              type="button"
              key={`${image.url}-${index}`}
              onClick={() => setActiveUrl(image.url)}
              className={`relative aspect-square w-[68px] shrink-0 overflow-hidden rounded-lg border bg-white transition-all md:w-full ${
                image.url === activeUrl ? "border-copper ring-2 ring-copper/20" : "border-hair hover:border-copper/60"
              }`}
              aria-label={`Ver imagen ${index + 1} de ${productName}`}
            >
              <Image
                src={image.url}
                alt={image.alt || `${productName} ${index + 1}`}
                fill
                unoptimized
                className="object-contain p-1"
                sizes="76px"
              />
            </button>
          ))}
        </div>
      )}

      <div className={`${galleryImages.length > 1 ? "order-1 md:order-2" : "md:col-span-2"} relative flex aspect-square max-h-[610px] w-full items-center justify-center overflow-hidden rounded-2xl border border-hair bg-white shadow-sm`}>
        {active ? (
          <Image
            src={active.url}
            alt={active.alt || productName}
            fill
            unoptimized
            priority
            className="object-contain p-2 sm:p-4"
            sizes="(max-width:768px) 100vw, 50vw"
          />
        ) : (
          <div className="flex flex-col items-center gap-3 text-copper/70">
            <Package size={150} strokeWidth={0.8} />
            <span className="font-mono text-xs font-semibold uppercase tracking-wide">Imagen en preparación</span>
          </div>
        )}
        <span className="absolute bottom-3 left-3 rounded-full border border-hair bg-white/95 px-3 py-1.5 text-[11px] font-semibold text-slate-dark shadow-sm">
          {selected?.image && active?.url === selected.image ? selected.name : selected && !selected.image ? "Imagen de referencia · variante sin foto" : "Imagen de la referencia"}
        </span>
      </div>
    </div>
  );
}
