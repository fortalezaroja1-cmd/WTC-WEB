"use client";

import { useEffect, useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";

const colors = [
  ["Verde", "#078247"], ["Blanco", "#fff"], ["Negro", "#17191b"], ["Rojo", "#e42920"],
];
const end = Number(0);
const price = (n: number) => "$" + (160000 * n).toLocaleString("es-CO");

export function RollFeature({ children, enabled }: { children: ReactNode; enabled: boolean }) {
  const [index, select] = useState(0);
  const [qty, change] = useState(1);
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    if (!enabled || !end) return;
    const tick = () => setNow(Date.now());
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [enabled]);
  if (!enabled || (end && now && now >= end)) return <>{children}</>;
  const seconds = Math.max(0, Math.ceil((end - (now || end)) / 1000));
  const digits = [Math.floor(seconds/86400),Math.floor(seconds/3600)%24,Math.floor(seconds/60)%60,seconds%60].map(n => String(n).padStart(2,"0"));
  const [color] = colors[index];
  return <section id="rollo-9-hilos" className="scroll-mt-32 bg-[#faf5ed] text-[#191b1a]">
    <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 bg-[#ff782e] px-3 py-2 text-xs font-bold sm:gap-8 sm:text-base">
      <span>{end ? "Fin de campaña" : "Calibre 12 · 100 m"}</span>
      {!!end && now !== null && <time className="font-mono tabular-nums">{digits[0]}d {digits.slice(1).join(":")}</time>}
      <a className="rounded-full bg-[#191b1a] px-4 py-2 text-white" href="#colores-9-hilos">Ver colores ↓</a>
    </div>
    <div className="mx-auto grid max-w-[1180px] items-center gap-4 px-5 py-6 md:grid-cols-2 md:gap-12 md:py-10">
      <div>
        <p className="font-bold uppercase tracking-wider text-sm">Cable calibre 12 · 9 hilos en aleación</p>
        <h1 className="mt-3 font-display text-4xl font-extrabold leading-none tracking-tight sm:text-6xl">100 metros.<br/><span className="text-[#c83f00]">Envío incluido.</span></h1>
        <div className="relative mx-auto max-w-[265px] sm:max-w-[385px]">
          <Image key={color} priority src={`/hero/rollo-9-hilos-${color.toLowerCase()}.png`} alt={`Ilustración del rollo en color ${color.toLowerCase()}`} className="w-full mix-blend-multiply" width={1254} height={1254} sizes="(max-width:640px) 265px, 385px"/>
          <span className="absolute right-0 top-3 rotate-6 rounded-full bg-[#191b1a] px-4 py-3 text-sm font-bold text-white">$1.600/m</span>
        </div>
        <p className="text-center text-xs text-stone-600">Imagen ilustrativa · Sin certificación RETIE</p>
      </div>
      <div id="colores-9-hilos" className="scroll-mt-40 rounded-3xl border border-stone-200 bg-white p-5 shadow-sm sm:p-8">
        <p className="text-xs font-bold uppercase tracking-widest text-stone-600">Precio previsto por rollo · IVA incluido</p>
        <p className="my-2 font-display text-5xl font-extrabold tracking-tight sm:text-6xl">$160.000</p>
        <p className="mb-5 text-sm font-semibold text-[#9e340b]">Venta pendiente de verificación técnica. Aún no se reciben pedidos.</p>
        {!!end && <div className="mb-5 rounded-2xl bg-[#191b1a] p-4 text-white">
          <p className="text-sm font-bold">Campaña hasta el 23 de diciembre de 2026, 11:59 p. m. (Colombia)</p>
          <div className="mt-3 grid grid-cols-4 gap-2 text-center">{digits.map((d,i)=><div key={i} className="rounded-lg bg-[#faf5ed] py-2 text-xs text-stone-800"><b className="block text-2xl tabular-nums text-[#bd4000]">{now ? d : "–"}</b>{["días","horas","min","seg"][i]}</div>)}</div>
        </div>}
        <p className="font-bold">Elige el color</p>
        <div className="mt-2 grid grid-cols-4 gap-2">{colors.map(([name,hex],i)=><button key={name} type="button" aria-pressed={i===index} onClick={()=>select(i)} className={`rounded-xl border-2 py-3 text-xs font-bold sm:text-sm ${index===i?"border-[#cf4800] bg-orange-50":"border-stone-200"}`}><span className="mx-auto mb-1 block h-6 w-6 rounded-full border border-stone-300" style={{background:hex}}/>{name}</button>)}</div>
        <div className="mt-5 flex items-center justify-between gap-2">
          <b className="text-sm">Simular cantidad</b>
          <div className="flex items-center rounded-full border border-stone-300">
            <button type="button" className="h-11 w-11 disabled:opacity-30" aria-label="Restar rollo" disabled={qty<=1} onClick={()=>change(q=>Math.max(1,q-1))}>−</button>
            <b>{qty}</b>
            <button type="button" className="h-11 w-11 disabled:opacity-30" aria-label="Sumar rollo" disabled={qty>=80} onClick={()=>change(q=>Math.min(80,q+1))}>+</button>
          </div>
        </div>
        <div aria-live="polite" className="my-4 flex justify-between border-t border-stone-200 pt-4 font-bold"><span>{color} · {qty*100} m</span><span>{price(qty)}</span></div>
        <Link href="/productos" className="block rounded-full bg-[#bd3c00] px-3 py-4 text-center font-bold text-white">Ver productos disponibles →</Link>
      </div>
    </div>
  </section>;
}
