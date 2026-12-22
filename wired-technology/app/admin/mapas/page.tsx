"use client";
import {useState,useEffect} from "react";
import {META_PIXEL_ID} from "@/lib/meta-events";
type Point={kind:string;x:number;y:number;n:number};
const kinds:Record<string,string>={add:"Agregar productos",buy:"Ir a comprar o pagar",nav:"Navegación",link:"Otros enlaces",button:"Otros botones",other:"Resto de la página"};
const box="rounded-2xl bg-white border border-slate-200 p-4 shadow-sm";
const input="rounded-lg bg-white border border-slate-300 p-2 min-w-0";
export default function HeatDashboard(){
 const [device,d]=useState("mobile"),[path,p]=useState("/"),[days,t]=useState("7"),[tick,bump]=useState(0);
 const [data,set]=useState<{routes:{path:string;n:number}[];points:Point[]}>(),[error,fail]=useState(false);
 useEffect(()=>{
  let active=true;set(undefined);fail(false);
  fetch("/api/admin/heat?"+new URLSearchParams({path,device,days}),{cache:"no-store"}).then(async r=>{if(!r.ok)throw Error();const body=await r.json();if(active)set(body)}).catch(()=>{if(active)fail(true)});
  return ()=>{active=false}
 },[device,path,days,tick]);
 const points=data?.points||[];
 const sum=(k:string,x?:number)=>points.reduce((n,a)=>n+(a.kind===k&&(x===undefined||x===a.x)?a.n:0),0);
 const views=sum("view"),clicks=points.filter(a=>kinds[a.kind]),total=clicks.reduce((n,a)=>n+a.n,0);
 const grid=Array(800).fill(0);for(const a of clicks)grid[a.y*20+a.x]+=a.n;
 const max=Math.max(...grid,1);
 const paths=Array.from(new Set(["/","/productos","/productos/cable-andes-7-hilos-12-100-m",path,...(data?.routes||[]).map(r=>r.path)]));
 return <div className="mx-auto max-w-6xl space-y-4 text-sm text-slate-900">
 <header className="flex flex-wrap items-center justify-between gap-3"><div><h1 className="text-2xl font-bold">Mapas de calor</h1><p>Interacciones del catálogo · Hora de Bogotá</p></div><button className="rounded-lg bg-slate-950 px-4 py-2 text-white" onClick={()=>bump(tick+1)}>Actualizar</button></header>
 <section className={box+" grid gap-2 lg:grid-cols-[1fr_auto_auto_auto]"}>
  <select aria-label="Página" className={input} value={path} onChange={e=>p(e.target.value)}>{paths.map(k=><option key={k} value={k}>{k==="/"?"Inicio":k} · {data?.routes.find(r=>r.path===k)?.n||0} vistas</option>)}</select>
  <select aria-label="Dispositivo" className={input} value={device} onChange={e=>d(e.target.value)}><option value="mobile">Celular</option><option value="desktop">Computador</option></select>
  <select aria-label="Período" className={input} value={days} onChange={e=>t(e.target.value)}><option value="1">Hoy</option><option value="7">Últimos 7 días</option><option value="30">Últimos 30 días</option></select>
  <a href={path} target="_blank" rel="noopener" className="p-2 font-semibold text-cyan-800">Abrir página ↗</a>
 </section>
 {error?<p role="alert">No se pudieron consultar las métricas. Revisa la sesión e intenta actualizar.</p>:!data?<p>Cargando…</p>:<>
 <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{[["Vistas",views],["Clics",total],["Clics en agregar",sum("add")],["Llegaron al final",views?Math.min(100,Math.round(sum("depth",4)*100/views))+"%":"—"]].map(([label,n])=><div className={box} key={label}>{label}<b className="mt-1 block text-2xl">{n}</b></div>)}</div>
 {!points.length&&<p className="rounded-xl bg-cyan-50 p-4">Aún no hay interacciones para esta selección. Solo se cuentan visitas con permiso para mapas de calor.</p>}
 <div className="grid items-start gap-4 lg:grid-cols-2"><section className={box}><h2 className="mb-2 text-base font-bold">Clics por zona</h2>
 <p className="mb-4 text-xs">Vista proporcional de la página completa. Cada celda representa 5% del ancho y 2,5% del alto.</p>
 <div className="flex gap-2"><div className="flex flex-col justify-between text-xs text-slate-500">{[0,25,50,75,100].map(n=><span key={n}>{n}%</span>)}</div>
 <div className="grid h-[480px] flex-1 gap-px overflow-hidden rounded-lg bg-slate-800" style={{gridTemplateColumns:"repeat(20,1fr)",gridTemplateRows:"repeat(40,1fr)"}}>{grid.map((n,i)=><div key={i} title={n+" clics · "+(i%20*5)+"% horizontal · "+Math.floor(i/20)*2.5+"% vertical"} style={{background:n?"hsl("+Math.round(190*(1-Math.sqrt(n/max)))+" 94% 55%)":"#0d1826"}}/>)}</div></div>
 <div className="mt-3 flex items-center gap-3 text-xs">Menos<div className="h-2 flex-1 rounded-full bg-gradient-to-r from-cyan-400 via-yellow-400 to-red-500"/>Máximo {total?max:0}</div></section>
 <div className="space-y-4">{[true,false].map(depth=><section className={box} key={String(depth)}><h2 className="text-base font-bold">{depth?"Profundidad de lectura":"Dónde hacen clic"}</h2>
 {(depth?[1,2,3,4].map(i=>({label:i*25+"% de la página",n:sum("depth",i)})):Object.keys(kinds).map(k=>({label:kinds[k],n:sum(k)})).sort((a,b)=>b.n-a.n)).map(({label,n})=>{
 const pct=Math.min(100,Math.round(n*100/((depth?views:total)||1)));
 return <div className="mt-4" key={label}><div className="mb-1 flex justify-between"><span>{label}</span><b>{n} · {pct}%</b></div><div className="h-2 rounded-full bg-slate-100"><div className="h-full rounded-full bg-cyan-600" style={{width:pct+"%"}}/></div></div>
 })}</section>)}</div></div></>}
 <section className={box}><b>Meta Pixel · {META_PIXEL_ID}</b><p>Visita, vista de producto, carrito, inicio de pago, pedido y compra aprobada. Verifica la recepción de eventos en <a className="underline" target="_blank" rel="noopener" href="https://business.facebook.com/events_manager2/">Meta Events Manager</a>.</p><p className="mt-2 text-xs">Los mapas cuentan clics, no ventas ni usuarios únicos. Excluyen checkout, formularios y administración. La posición puede variar en páginas dinámicas.</p></section>
 </div>
}