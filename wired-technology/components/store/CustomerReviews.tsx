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

const samples = [
  [1, "Rollos de alambre Centelsa empacados"],
  [0, "Alambre verde"],
  [2, "Rollo protegido para el envío"],
  [3, "El pedido antes del despacho y al recibirlo"],
  [4, "Pedido de ocho rollos"],
  [5, "Alambre Centelsa y accesorios Mercury"],
  [6, "Tableros Mercury"],
  [7, "Seis comentarios breves sobre pedidos y atención"],
] as const;

export function ReviewSamples() {
  const track = useRef<HTMLDivElement>(null);
  const modal = useRef<HTMLDialogElement>(null);
  const [index, setIndex] = useState(0);
  const step = (delta: number) => setIndex(i => (i + delta + samples.length) % samples.length);
  const scroll = (delta: number) => {
    const el = track.current;
    if (el) el.scrollBy({ left: delta * ((el.firstElementChild?.clientWidth ?? 300) + 16), behavior: "smooth" });
  };
  const control = "grid h-11 w-11 place-items-center rounded-full bg-slate-950 text-white hover:text-cyan-300 focus-visible:ring-2 focus-visible:ring-cyan-500";
  return <section id="muestras" aria-labelledby="sample-title" className="mx-auto max-w-[1180px] scroll-mt-32 px-5 pt-10">
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-cyan-900/15 pt-6">
      <div>
        <h2 id="sample-title" className="text-2xl font-bold text-slate-950">Reseñas de muestra</h2>
        <p className="mt-1 text-sm text-slate-700">Ejemplos ilustrativos. No cuentan para la calificación de Wired.</p>
      </div>
      <div className="flex gap-2">
        <button type="button" aria-label="Desplazar muestras a la izquierda" className={control} onClick={() => scroll(-1)}><ChevronLeft /></button>
        <button type="button" aria-label="Desplazar muestras a la derecha" className={control} onClick={() => scroll(1)}><ChevronRight /></button>
      </div>
    </div>
    <div ref={track} className="flex snap-x snap-mandatory gap-4 overflow-x-auto py-4">
      {samples.map(([id, title], i) => <button type="button" key={id} aria-haspopup="dialog" aria-label={"Ampliar muestra " + (i+1) + ". " + title}
        onClick={() => { setIndex(i); modal.current?.showModal(); }}
        className="flex w-[min(78vw,310px)] shrink-0 snap-start flex-col overflow-hidden rounded-2xl bg-white p-2 shadow-sm hover:ring-2 hover:ring-cyan-400">
        <img src={"/muestras/" + id + ".jpg"} alt={title} loading="lazy" className="h-64 w-full object-contain"/>
        <span className="mt-2 flex w-full items-center justify-between rounded-xl bg-slate-950 px-4 py-3 text-xs font-bold text-cyan-200"><span>Muestra {i+1} de {samples.length}</span>Ampliar ↗</span>
      </button>)}
    </div>
    <dialog ref={modal} aria-label="Reseñas de muestra" className="fixed inset-0 m-auto w-[min(94vw,760px)] rounded-2xl bg-white p-3 backdrop:bg-black/80"
      onKeyDown={e => { if (e.key === "ArrowLeft") step(-1); if (e.key === "ArrowRight") step(1); }}>
      <div className="mb-2 flex items-center justify-between text-sm font-bold text-slate-900">
        <span aria-live="polite">Muestra {index+1} de {samples.length} · Diseño ilustrativo</span>
        <button type="button" className={control} aria-label="Cerrar muestra" onClick={() => modal.current?.close()}>✕</button>
      </div>
      <img src={"/muestras/" + samples[index][0] + ".jpg"} loading="lazy" alt={samples[index][1]} className="max-h-[65dvh] w-full object-contain"/>
      <div className="mt-2 flex items-center justify-between gap-2">
        <button type="button" aria-label="Muestra anterior" className={control} onClick={() => step(-1)}><ChevronLeft /></button>
        <button type="button" aria-label="Muestra siguiente" className={control} onClick={() => step(1)}><ChevronRight /></button>
      </div>
    </dialog>
  </section>;
}
