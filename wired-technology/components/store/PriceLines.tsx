import {formatCOP as cop} from "@/lib/utils";
export function PriceLines({net,discount=0,catalog=0,target,rate,gift}:{net:number;discount?:number;catalog?:number;target?:string;rate?:number;gift?:string}){
 return <div className="space-y-1 text-sm">
 <div className="flex justify-between gap-2"><span>Productos a precio de lista</span><span>{cop(net+catalog+discount)}</span></div>
 {catalog>0&&<div className="flex justify-between gap-2 text-green"><span>Descuentos del catálogo</span><span>−{cop(catalog)}</span></div>}
 {discount>0&&<div className="rounded-lg bg-cyan-50 p-2 text-graphite"><div className="flex justify-between gap-2 font-bold"><span>Bono ganado {rate?rate+"%":""}</span><span>−{cop(discount)}</span></div>{target&&<p className="break-words text-xs">1 × {target}</p>}</div>}
 <div className="flex justify-between gap-2 font-bold"><span>Subtotal de productos</span><span>{cop(net)}</span></div>
 {catalog+discount>0&&<p className="text-right text-xs font-semibold text-green">Ahorras {cop(catalog+discount)}</p>}
 {gift&&<div className="rounded-xl border border-cyan-200 bg-cyan-50 p-2.5 text-graphite" role="status">
   <div className="flex items-center justify-between gap-2 font-bold"><span>Te llevas 1 regalo</span><span className="text-xs uppercase text-green">Gratis</span></div>
   <p className="my-1 text-sm">1 × {gift}</p>
   <div className="flex justify-between gap-2 border-t border-cyan-200 pt-1 font-bold"><span>Total de regalos (1)</span><span>$0</span></div>
 </div>}
 </div>
}