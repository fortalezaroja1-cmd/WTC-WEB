import Link from "next/link";
import {rollImages,type Roll} from "@/lib/rolls";
import {ProductGallery} from "./ProductGallery";
import {formatCOP} from "@/lib/utils";
export function RollDetails({roll}:{roll:Roll}){
 return <div className="mx-auto max-w-[1320px] px-4 py-6 sm:px-8">
   <Link className="font-semibold text-copper" href="/categorias/cables-y-alambres">← Cables y Alambres</Link>
   <div className="mt-6 grid items-start gap-7 lg:grid-cols-[1.25fr_1fr]">
     <ProductGallery images={rollImages(roll)} productName={roll.name}/>
     <div className="space-y-5 lg:pt-6">
       <span className="rounded-md bg-[#06141e] px-3 py-2 text-sm font-bold text-neon">Envío incluido</span>
       <h1 className="font-display text-3xl font-bold sm:text-4xl">{roll.name}</h1>
       <strong className="block text-3xl text-[#006584]">{roll.amount?formatCOP(roll.amount)+" por rollo":"Consultar precio"}</strong>
       {roll.amount>0?<><p>100 metros por rollo · {formatCOP(roll.amount/100)} por metro</p>
        <p>Colores de referencia</p><div className="flex flex-wrap gap-3">{["Verde","Blanco","Negro","Rojo"].map((name,i)=><span className="flex items-center gap-1.5 text-sm" key={name}><span className="size-5 rounded-full border" style={{background:["#087847","#fff","#141414","#dc2626"][i]}}/>{name}</span>)}</div>
        <p className="rounded-xl bg-slate-100 p-4 text-sm">Precio previsto. Sin certificación RETIE. Venta pendiente de verificación técnica.</p></>:<p>Confirma con Wired el metraje, los colores y la disponibilidad del rollo antes de pagar.</p>}
       <Link className="block rounded-xl bg-graphite px-4 py-4 text-center font-bold text-white" href={"/checkout?consulta="+roll.mode}>{roll.amount?"Elegir color y cantidad":"Elegir cantidad y cotizar"} →</Link>
       <p className="text-sm text-muted">Consulta sin cobro por WhatsApp. Las imágenes son ilustrativas.</p>
     </div>
   </div>
 </div>
}