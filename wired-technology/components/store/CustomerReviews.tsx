"use client";

import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight, MessageSquareQuote, Star } from "lucide-react";
import { customerReviews } from "@/lib/customer-reviews";

const reviews = customerReviews.filter(review => review.publicationApproved && review.image && review.comment);

export function CustomerReviews() {
  const rail = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(false);
  const move = (direction: number) => rail.current?.scrollBy({ left: direction * 350, behavior: "smooth" });
  if (!reviews.length) return null;
  return <section id="opiniones" aria-labelledby="customer-reviews-title" className="mx-auto max-w-[1180px] px-5 pt-14">
    <div className="mb-7 flex flex-wrap items-end justify-between gap-3">
      <div>
        <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-copper"><MessageSquareQuote size={17} /> Opiniones de clientes</p>
        <h2 id="customer-reviews-title" className="mt-2 font-display text-3xl font-extrabold tracking-tight sm:text-5xl">Experiencias reales con Wired</h2>
        <p className="mt-3 text-sm text-slate-dark">Desliza para conocer las opiniones compartidas por nuestros clientes.</p>
      </div>
      <div className="flex gap-2">
        <button type="button" aria-label="Ver reseñas anteriores" onClick={() => move(-1)} className="flex h-12 w-12 items-center justify-center rounded-full border border-hair bg-white"><ChevronLeft /></button>
        <button type="button" aria-label="Ver más reseñas" onClick={() => move(1)} className="flex h-12 w-12 items-center justify-center rounded-full border border-hair bg-white"><ChevronRight /></button>
      </div>
    </div>
    <div ref={rail} aria-label="Reseñas de clientes" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onFocusCapture={() => setPaused(true)} onBlurCapture={event => { if (!event.currentTarget.contains(event.relatedTarget)) setPaused(false); }} onTouchStart={() => setPaused(true)} className="overflow-x-auto rounded-2xl pb-3 [scrollbar-width:thin]" tabIndex={0}>
      <div className={`reviews-track flex w-max gap-4 ${paused ? "reviews-paused" : ""}`}>
        {[...reviews, ...reviews].map((review, index) => <article key={`${review.id}-${index}`} aria-hidden={index >= reviews.length} className="w-[min(83vw,330px)] shrink-0 overflow-hidden rounded-[26px] border border-white bg-white p-3 shadow-sm">
          <div className="overflow-hidden rounded-2xl bg-[#f7f5f2]"><img src={review.image} alt={`Reseña compartida por ${review.displayName}`} loading="lazy" className="block h-auto w-full" /></div>
          <div className="p-3">
            <div className="flex items-center gap-1 text-[#f6bf00]" aria-label={`${review.rating} de 5 estrellas`}>{[1,2,3,4,5].map(star => <Star key={star} size={15} fill={star <= Math.floor(review.rating) ? "currentColor" : "none"}/>)}<span className="ml-1 text-xs font-semibold text-slate-dark">{review.rating.toLocaleString("es-CO")} de 5</span></div>
            <p className="mt-3 text-sm font-semibold leading-relaxed text-graphite">“{review.comment}”</p>
            <p className="mt-2 text-xs text-muted">{review.displayName} · Cliente de Wired</p>
          </div>
        </article>)}
      </div>
    </div>
  </section>;
}
