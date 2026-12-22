"use client";
import {useRouter} from "next/navigation";
import {useCart} from "./CartProvider";
import {getPublicPrice,formatCOP,MIN_PRODUCTS} from "@/lib/utils";
import Image from "next/image";
import {useEffect,useRef,useState} from "react";
import {ChevronLeft,ChevronRight,ArrowRight,Pause,Play} from "lucide-react";

export function CampaignBuy({sku,compact=false}:{sku:string;compact?:boolean}){
 const {items,addItem,recommendations,hydrated}=useCart();
 const router=useRouter();
 const [busy,setBusy]=useState(false);
 const product=recommendations.find(p=>p.sku===sku);
 if(!product||product.hasVariants||!product.price||!product.stock)return null;
 const unit=getPublicPrice(product.price,sku);
 if(unit<=0)return null;
 const current=items.find(i=>i.productId===product.id);
 const subtotal=items.reduce((sum,i)=>sum+getPublicPrice(i.price,i.sku)*i.qty,0);
 const qty=Math.max(current?0:1,Math.ceil((MIN_PRODUCTS-subtotal)/unit));
 const count=(current?.qty||0)+qty;
 const label=qty===0?"Ir al pago":qty>1?"Comprar "+qty+" por "+formatCOP(qty*unit):current?"Sumar 1 e ir al pago":"Comprar ahora";
 const style=compact?"inline-flex min-h-10 items-center gap-1 rounded-lg bg-graphite px-3 text-xs font-bold text-white":"inline-flex min-h-12 items-center gap-2 rounded-md bg-[#35e5ff] px-4 font-bold text-graphite hover:bg-paper sm:px-6";
 if(count>product.stock)return <a className={style} href={"/productos/"+product.slug}>Ver disponibilidad</a>;
 return <button type="button" disabled={!hydrated||busy} className={style} onClick={()=>{
   if(busy||!hydrated)return;
   setBusy(true);
   if(qty>0)addItem({productId:product.id,variantId:null,name:product.name,sku,price:product.price,qty,image:product.image,slug:product.slug},false);
   router.push("/checkout");
 }}>{busy?"Abriendo…":label}<ArrowRight size={16}/></button>
}

export function WiredCampaigns({phone,price,initial=0}:{phone:string;price:string;initial?:number}){
 const wa=(s:string)=>"https://wa.me/"+phone+"?text="+encodeURIComponent(s);
 const {recommendations}=useCart();
 const mercury=recommendations.find(p=>p.sku==="WT-INT-2"&&!p.hasVariants&&p.price>0&&p.stock>0);
 const andes=recommendations.find(p=>p.sku==="WT-ANDES-7H-12");
 const slides=[
 {label:"Mercury",file:"interruptor",tag:"Mercury  /  Línea de lujo",title:"Enciende tu",accent:"estilo",body:mercury?mercury.name+" · "+formatCOP(getPublicPrice(mercury.price,mercury.sku))+".":"Interruptores, tomas y paneles LED para renovar tu espacio.",cta:"Explorar Mercury",href:"/productos?q=mercury",alt:"Interruptor doble negro en una sala con paneles LED"},
 andes?{label:"Andes 7 hilos",file:"bodega",tag:"Andes Cables  /  Calibre 12",title:"Cable 7 hilos",accent:"Envío gratis",body:andes.name+" desde "+formatCOP(getPublicPrice(andes.price,andes.sku))+".",cta:"Elegir color y comprar",href:"/productos/cable-andes-7-hilos-12-100-m",alt:"Rollos de cable en bodega"}:{label:"Cables",file:"bodega",tag:"Wired",title:"Cables y",accent:"alambres",body:"Elige el calibre y la presentación para tu proyecto.",cta:"Ver cables",href:"/categorias/cables-y-alambres",alt:"Rollos de cable"},
 {label:"Aluminio",file:"despacho",tag:"Alambre de aluminio  /  Calibre 12",title:"Aluminio #12",accent:"Envío gratis",body:"Rojo, blanco y negro. Elige tus rollos y consulta el precio.",cta:"Elegir color y cantidad",href:"/productos/alambre-aluminio-12",alt:"Detalle de un conductor de aluminio en el área de despacho"},
 {label:"Ofertas",file:"mostrador",tag:"Ofertas web  /  Iluminación",title:"Bombillo LED",accent:price?"9 W · "+price:"9 W",body:price?"Precio por unidad · Pedido mínimo de $5.000 combinando productos.":"Consulta el precio y la disponibilidad.",cta:price?"Ver bombillo":"Consultar precio",href:price?"/productos/bombillo-led-9w":wa("Hola Wired, quiero consultar por el bombillo de 9 W."),alt:"Bombillo LED en mano frente al estante de iluminación"}
 ];
 const [idx,set]=useState(initial),[pause,stop]=useState(false);
 const start=useRef<number|null>(null);
 useEffect(()=>{if(window.matchMedia("(prefers-reduced-motion: reduce)").matches)stop(true)},[]);
 useEffect(()=>{if(pause)return;const t=setTimeout(()=>set(n=>(n+1)%4),3000);return()=>clearTimeout(t)},[pause,idx]);
 function go(n:number){stop(true);set((n+4)%4)}
 const s=slides[idx];
 const direct=idx===0&&mercury?mercury.sku:idx===3&&price?"WT-BOMB-9W":null;
 return <section aria-label="Campañas de Wired" aria-roledescription="carrusel" className="relative isolate overflow-hidden bg-[#050910] text-paper"
 onKeyDown={e=>{if(e.key==="ArrowLeft")go(idx-1);if(e.key==="ArrowRight")go(idx+1)}}
 onTouchStart={e=>start.current=e.touches[0].clientX} onTouchEnd={e=>{if(start.current!==null){const dx=e.changedTouches[0].clientX-start.current;if(Math.abs(dx)>55)go(idx+(dx<0?1:-1));start.current=null}}}>
 <div className="absolute inset-x-0 top-0 -z-20 h-[56%] md:h-full">
 {slides.map((v,k)=><Image key={v.file} src={"/ferreteria/"+v.file+".jpg"} alt={v.alt} aria-hidden={idx!==k} priority={k===initial} loading={k===initial?undefined:"eager"} unoptimized fill className={"object-cover object-[75%_45%] transition-opacity duration-500 motion-reduce:transition-none md:object-center "+(idx===k?"opacity-100":"opacity-0")}/>)}
 </div>
 <div className="absolute inset-0 -z-10 bg-[linear-gradient(0deg,#050910_44%,transparent_69%)] md:bg-[linear-gradient(90deg,rgba(3,9,16,.94),rgba(3,9,16,.62)_35%,transparent_66%),linear-gradient(0deg,rgba(10,10,12,.7),transparent_22%)]"/>
 {(idx===1||idx===2)&&<a href={s.href} onPointerDown={()=>stop(true)} onFocus={()=>stop(true)} aria-label={"Ver galería de "+s.label} className="absolute right-0 top-0 z-10 h-[38%] w-full md:h-[80%] md:w-[44%]"><span className="absolute bottom-3 right-5 rounded-full bg-black/75 px-4 py-2 text-sm font-bold text-white">Ver 5 imágenes →</span></a>}
 <div className="mx-auto flex h-[600px] max-w-[1536px] flex-col justify-end px-5 pb-3 sm:px-10 md:h-[clamp(520px,47vw,810px)] md:px-[6vw] md:pb-6">
 <div className="flex h-[305px] flex-col justify-center md:h-auto md:flex-1 md:pt-6">
 <div aria-live={pause?"polite":"off"}>
 <p className="flex items-center gap-3 text-xs font-bold uppercase tracking-[.15em] text-paper sm:text-sm"><span className="h-[3px] w-8 bg-[#35e5ff]"/>{s.tag}</p>
 <h1 className="mt-3 font-display text-[clamp(2.25rem,11vw,3.2rem)] font-bold uppercase leading-[1.07] tracking-[-.025em] md:text-[clamp(3rem,5.8vw,6.7rem)]">{s.title}<span className="block text-[#35e5ff]">{s.accent}</span></h1>
 <p className="mt-3 max-w-md text-base leading-tight text-paper md:mt-5 md:max-w-[38vw] md:text-lg">{s.body}</p>
 <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm sm:gap-x-5 sm:text-base" onPointerDown={()=>stop(true)} onFocus={()=>stop(true)}>{direct?<CampaignBuy key={direct} sku={direct}/>:<a href={s.href} onFocus={e=>{if(e.currentTarget.matches(":focus-visible"))stop(true)}} className="inline-flex min-h-12 items-center gap-3 rounded-md bg-[#35e5ff] px-4 font-bold text-graphite hover:bg-paper sm:px-6">{s.cta}<ArrowRight size={18}/></a>}<a href={direct?s.href:"/productos"} className="font-semibold underline underline-offset-4">{direct?(idx===0?"Ver Mercury":"Ver ficha"):"Catálogo"}</a></div>
 </div></div>
 <div className="flex items-center gap-2 border-t border-white/30 pt-2 sm:gap-5">
 <button aria-label="Campaña anterior" onClick={()=>go(idx-1)} className="grid size-8 place-items-center"><ChevronLeft size={20}/></button>
 {slides.map((v,k)=><button key={v.file} aria-pressed={idx===k} onClick={()=>go(k)} className={"min-h-11 text-xs font-bold sm:text-base "+(idx===k?"text-[#65edff] underline underline-offset-4":"text-paper")}>{v.label}</button>)}
 <button aria-label="Campaña siguiente" onClick={()=>go(idx+1)} className="grid size-8 place-items-center"><ChevronRight size={20}/></button>
 <span className="ml-auto hidden text-xs text-white/85 sm:block">Imagen ilustrativa</span>
 <button type="button" aria-label={pause?"Reproducir carrusel":"Pausar carrusel"} onClick={()=>stop(!pause)} className="ml-auto grid size-9 shrink-0 place-items-center rounded-full border border-white/60 sm:ml-0">{pause?<Play size={15}/>:<Pause size={15}/>}</button>
 </div></div></section>
}