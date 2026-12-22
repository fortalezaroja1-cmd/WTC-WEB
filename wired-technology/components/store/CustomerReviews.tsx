"use client";
import {useRef,useState} from "react";
import {ChevronLeft,ChevronRight,Expand,X} from "lucide-react";
import {approvedCustomerReviews, type CustomerReview} from "@/lib/customer-reviews";
import {StoreRating} from "./StoreRating";

function Photo({item,large=false}:{item:CustomerReview;large?:boolean}){
 const label="Foto de "+item.displayName+" · "+(item.topic||"Pedido en Wired");
 if(!item.frame)return <img src={item.image} loading="lazy" alt={label} className="h-full w-full object-contain"/>;
 const [width,height,x,y,w,h]=item.frame;
 return <span className="relative block overflow-hidden rounded-lg" style={{aspectRatio:w+"/"+h,width:"100%",maxHeight:"100%",height:"auto",flexShrink:0,
 maxWidth:(large?60:192)*w/h+(large?"dvh":"px")}}>
  <img src={item.image} loading="lazy" alt={label} className="absolute" style={{maxWidth:"none",width:100*width/w+"%",height:100*height/h+"%",left:-100*x/w+"%",top:-100*y/h+"%"}}/>
 </span>
}

export function CustomerReviews({context=""}:{context?:string}){
 const rail=useRef<HTMLDivElement>(null);
 const modal=useRef<HTMLDialogElement>(null);
 const [selected,setSelected]=useState<CustomerReview|null>(null);
 function score(r:CustomerReview){
   if(!context)return 0;
   const topic=r.topic||"";
   if(/mercury/i.test(context)&&/mercury/i.test(topic))return /tablero/i.test(context)&&/tablero/i.test(topic)?6:4;
   if(/alambre/i.test(context)&&/alambre/i.test(topic))return 4;
   if(/cable|alambre|rollo/i.test(context)&&/rollo|calibre|cable/i.test(topic))return 3;
   return /entrega|despacho/i.test(topic)?2:!topic?1:0;
 }
 const reviews=[...approvedCustomerReviews].sort((a,b)=>score(b)-score(a));
 const move=(d:number)=>{
   const el=rail.current;
   if(el)el.scrollBy({left:d*((el.firstElementChild?.clientWidth||320)+16),behavior:"smooth"});
 };
 const btn="grid h-11 w-11 place-items-center rounded-full bg-slate-950 text-white hover:text-cyan-300";
 return <section id="opiniones" aria-labelledby="review-title" className="mx-auto max-w-[1180px] scroll-mt-32 px-5 pt-10">
  <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
   <div><h2 id="review-title" className="mb-2 font-display text-2xl font-bold text-graphite sm:text-4xl">Opiniones de clientes de Wired</h2><StoreRating/></div>
   <div className="flex gap-2"><button type="button" aria-label="Ver reseñas anteriores" className={btn} onClick={()=>move(-1)}><ChevronLeft/></button>
   <button type="button" aria-label="Ver más reseñas" className={btn} onClick={()=>move(1)}><ChevronRight/></button></div>
  </div>
  <div ref={rail} className="flex snap-x snap-mandatory items-start gap-4 overflow-x-auto pb-4">
  {reviews.map(r=><article key={r.id} className="w-[min(81vw,336px)] shrink-0 snap-start rounded-2xl border border-cyan-100 bg-white p-4 text-graphite shadow-sm">
    <div className="flex items-center justify-between gap-2"><b>{r.displayName}</b>
     <span aria-label={r.rating+" de 5 estrellas"} className="inline-flex items-center gap-2 text-sm font-semibold">
      <span aria-hidden="true" className="relative tracking-wider text-slate-200">★★★★★<span className="absolute inset-y-0 left-0 overflow-hidden text-[#f6bf00]" style={{width:r.rating*20+"%"}}>★★★★★</span></span>
      {r.rating.toLocaleString("es-CO")}/5</span></div>
    <p className="mt-1 text-xs font-semibold text-[#006584]">{r.topic||"Experiencia de compra"}</p>
    <blockquote className="my-3 text-sm leading-relaxed">“{r.comment}”</blockquote>
    {r.image&&<button type="button" aria-label={"Ampliar foto de "+r.displayName} className="relative flex h-48 w-full items-center justify-center overflow-hidden rounded-xl bg-slate-50" onClick={()=>{setSelected(r);modal.current?.showModal()}}>
     <Photo item={r}/><Expand size={30} className="absolute bottom-2 right-2 rounded-full bg-black/70 p-1.5 text-white"/></button>}
  </article>)}
  </div>
  <dialog ref={modal} aria-label="Foto del pedido" className="fixed inset-0 m-auto w-[min(94vw,720px)] rounded-2xl bg-white p-4 text-graphite backdrop:bg-black/80">
   <div className="mb-2 flex items-center justify-between"><b>{selected?.displayName}</b><button type="button" aria-label="Cerrar foto" className={btn} onClick={()=>modal.current?.close()}><X/></button></div>
   {selected&&<><div className="flex h-[60dvh] items-center justify-center"><Photo item={selected} large/></div><p className="mt-3 text-sm">{selected.comment}</p></>}
  </dialog>
 </section>
}
