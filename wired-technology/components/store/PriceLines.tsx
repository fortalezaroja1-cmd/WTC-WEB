import {formatCOP as cop} from "@/lib/utils";
export function PriceLines({net,discount=0,catalog=0,target,rate,gift}:{net:number;discount?:number;catalog?:number;target?:string;rate?:number;gift?:string}){
 return <div className="space-y-1 text-sm">
 <div className="flex justify-between gap-2"><span>Productos a precio de lista</span><span>{cop(net+catalog+discount)}</span></div>
 {catalog>0&&<div className="flex justify-between gap-2 text-green"><span>Descuentos del catálogo</span><span>−{cop(catalog)}</span></div>}
 {discount>0&&<div className="rounded-lg bg-cyan-50 p-2 text-graphite"><div className="flex justify-between gap-2 font-bold"><span>Bono ganado {rate?rate+"%":""}</span><span>−{cop(discount)}</span></div>{target&&<p className="break-words text-xs">1 × {target}</p>}</div>}
 {gift&&<div className="flex justify-between gap-2 text-green"><span>{gift} · regalo por confirmar</span><span>$0</span></div>}
 <div className="flex justify-between gap-2 font-bold"><span>Subtotal de productos</span><span>{cop(net)}</span></div>
 {catalog+discount>0&&<p className="text-right text-xs font-semibold text-green">Ahorras {cop(catalog+discount)}</p>}
 </div>
}