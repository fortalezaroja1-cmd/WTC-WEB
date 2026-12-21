"use client";
import Image from "next/image";
import {useEffect,useRef,useState} from "react";
import {ChevronLeft,ChevronRight,ArrowRight,Pause,Play} from "lucide-react";

export function WiredCampaigns({phone,price,initial=0}:{phone:string;price:string;initial?:number}){
 const wa=(s:string)=>"https://wa.me/"+phone+"?text="+encodeURIComponent(s);
 const slides=[
 {label:"Mercury",file:"mercurio",tag:"Mercury · Iluminación y accesorios",title:"Renueva tu iluminación",accent:"con Mercury.",body:"¿Panel de incrustar o de sobreponer? Compara modelos, potencias y precios. Completa tu pedido con tomas e interruptores.",cta:"Ver productos Mercury",href:"/productos?q=mercury",alt:"Dos paneles LED y un controlador"},
 {label:"9 hilos",file:"nueve",tag:"Próximamente · Calibre 12 en aleación",title:"Cable de 9 hilos",accent:"Envío gratis",body:"Precio previsto de $160.000 por rollo de 100 m. Blanco, negro, verde o rojo. Sin certificación RETIE. Venta pendiente de verificación técnica.",cta:"Consultar ficha técnica",href:wa("Hola Wired, ¿cuándo estará disponible la ficha técnica del cable en aleación de 9 hilos #12?"),alt:"Rollos verde, negro, blanco y rojo"},
 {label:"Aluminio",file:"aluminio",tag:"Alambre aislado · Calibre 12",title:"Alambre de aluminio",accent:"Envío gratis",body:"Envíanos tu ciudad y la cantidad de rollos. Te confirmamos el precio y la disponibilidad. El envío gratis aplica a esta referencia.",cta:"Cotizar aluminio #12",href:wa("Hola Wired, quiero cotizar alambre de aluminio #12 con envío gratis. Mi ciudad y cantidad son "),alt:"Detalle del conductor de aluminio sobre una caja de envío"},
 {label:"Ofertas",file:"materiales",tag:"Ofertas web · Material eléctrico",title:"Completa tu lista",accent:price?"desde "+price+".":"con Wired.",body:price?"Bombillo LED de 9 W a "+price+" con IVA incluido. Revisa también los precios de tomas, breakers y paneles LED.":"Pregunta por las ofertas de bombillos, tomas, breakers y paneles disponibles para tu proyecto.",cta:price?"Ver bombillo LED":"Consultar ofertas",href:price?"/productos/bombillo-led-9w":wa("Hola Wired, ¿qué materiales tienen en promoción?"),alt:"Bombillo, interruptor automático, tomacorriente y cinta aislante"}
 ];
 const [idx,set]=useState(initial),[pause,stop]=useState(false),[over,hover]=useState(false);
 const start=useRef<number|null>(null);
 useEffect(()=>{if(window.matchMedia("(prefers-reduced-motion: reduce)").matches)stop(true)},[]);
 useEffect(()=>{if(pause||over)return;const t=setInterval(()=>{if(!document.hidden)set(n=>(n+1)%4)},8000);return()=>clearInterval(t)},[pause,over]);
 function go(n:number){set((n+4)%4);stop(true)}
 const s=slides[idx];
 return <div aria-label="Campañas de Wired" aria-roledescription="carrusel" role="region" className="mx-auto max-w-[1420px] px-4 py-5 sm:px-9 lg:py-9 xl:px-14"
 onMouseEnter={()=>hover(true)} onMouseLeave={()=>hover(false)}
 onKeyDown={e=>{if(e.key==="ArrowLeft")go(idx-1);if(e.key==="ArrowRight")go(idx+1)}}
 onTouchStart={e=>start.current=e.touches[0].clientX} onTouchEnd={e=>{if(start.current!==null){const dx=e.changedTouches[0].clientX-start.current;if(Math.abs(dx)>55)go(idx+(dx<0?1:-1));start.current=null}}}>
 <div className="grid items-center gap-5 lg:grid-cols-[.92fr_1.08fr] lg:gap-10">
 <div className="relative aspect-[3/2] overflow-hidden rounded-2xl bg-graphite lg:order-2 lg:rounded-[26px]">
 <Image key={s.file} src={"/ferreteria/"+s.file+".jpg"} alt={s.alt} priority unoptimized fill className="object-contain"/>
 <span className="absolute bottom-3 left-3 rounded-full bg-black/70 px-3 py-1 text-[11px] text-white">Imagen ilustrativa</span>
 <button type="button" aria-label={pause?"Reproducir carrusel":"Pausar carrusel"} onClick={()=>stop(!pause)} className="absolute bottom-2 right-2 grid size-10 place-items-center rounded-full bg-black/65 text-white">{pause?<Play size={16}/>:<Pause size={16}/>}</button>
 </div>
 <div aria-live={pause?"polite":"off"} className="lg:order-1">
 <p className="text-xs font-extrabold uppercase tracking-[.12em] text-copper">{s.tag}</p>
 <h1 className="mt-3 font-display text-[clamp(2rem,4.35vw,4rem)] font-extrabold leading-[1.04] tracking-[-.05em]">{s.title} <span className="block text-copper">{s.accent}</span></h1>
 <p className="mt-4 max-w-lg text-sm leading-relaxed text-slate-dark sm:text-lg">{s.body}</p>
 <div className="mt-5 flex flex-wrap items-center gap-3"><a href={s.href} onFocus={()=>stop(true)} className="inline-flex min-h-12 items-center gap-2 rounded-full bg-copper px-5 text-sm font-bold text-white hover:bg-copper-bright">{s.cta}<ArrowRight size={16}/></a><a href="/productos" className="text-sm font-bold underline underline-offset-4">Catálogo</a></div>
 </div></div>
 <div className="mt-5 flex items-center justify-center gap-1 sm:gap-3">
 <button aria-label="Campaña anterior" onClick={()=>go(idx-1)} className="grid size-9 shrink-0 place-items-center rounded-full border border-hair bg-white"><ChevronLeft size={18}/></button>
 {slides.map((v,k)=><button key={v.file} aria-pressed={idx===k} onClick={()=>go(k)} className={"min-h-11 border-b-2 px-1 text-[11px] font-bold sm:px-4 sm:text-sm "+(idx===k?"border-copper text-copper":"border-transparent text-slate-dark")}>{v.label}</button>)}
 <button aria-label="Campaña siguiente" onClick={()=>go(idx+1)} className="grid size-9 shrink-0 place-items-center rounded-full border border-hair bg-white"><ChevronRight size={18}/></button>
 </div></div>
}