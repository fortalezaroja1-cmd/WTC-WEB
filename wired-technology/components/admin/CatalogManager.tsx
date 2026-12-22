"use client";
import {useEffect,useState} from "react";
import {ArrowLeft,ArrowUpRight,Box,ChevronLeft,ChevronRight,Plus,Search,Trash2} from "lucide-react";
import {formatCOP as cop,getPublicPrice as price,getCatalogStock,isInventoryTracked as tracked,usesSharedProductInventory as shared,quoteOnly,IVA_RATE} from "@/lib/utils";
import {campaignRate} from "@/lib/wired-offers";

const panel="rounded-2xl border border-slate-200 bg-white shadow-sm";
const card=panel+" p-4 sm:p-5 space-y-4";
const btn="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-100 disabled:opacity-40";
const primary="inline-flex items-center justify-center gap-2 rounded-lg bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white shadow hover:bg-cyan-900 disabled:opacity-50";
const field="block w-full min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-normal text-slate-950 focus:outline-2 focus:outline-cyan-600 disabled:bg-slate-100 read-only:cursor-auto";
const states:Record<string,string>={PUBLISHED:"Publicado",DRAFT:"Borrador",ARCHIVED:"Archivado"};
const normalize=(s:string)=>s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
const live=(p:any)=>p.variants.filter((v:any)=>v.active);
const units=(p:any)=>getCatalogStock(+p.stock,live(p).map((v:any)=>({...v,stock:+v.stock})));
const from=(p:any)=>price(live(p).length?Math.min(...live(p).map((v:any)=>Number(v.price))):p.price,p.sku);
function net(final:string,sku:string,original:any){
 if(final==="")return null;
 if(original!=null&&price(original,sku)===+final)return original;
 return Math.round(Math.round(+final*100/(100-campaignRate(sku)))/(1+IVA_RATE)*100)/100;
}
function editable(p:any){
 const prep=(x:any)=>({...x,final:x.price==null?"":String(price(x.price,p.sku))});
 return {...prep(p),variants:p.variants.map(prep),reason:""};
}
function Label({title,children}:{title:string;children:React.ReactNode}){
 return <label className="flex min-w-0 flex-col gap-1.5 text-sm font-medium">{title}{children}</label>
}
const options=(items:any[])=>items?.map(i=><option key={i.id} value={i.id}>{i.name}</option>);
export default function CatalogManager({inventory=false}:{inventory?:boolean}){
 const [db,setDB]=useState<any>(),[q,query]=useState(""),[category,cat]=useState(""),[filter,tab]=useState("Todos"),[sort,order]=useState(""),[page,go]=useState(0);
 const [p,edit]=useState<any>(),[dirty,mark]=useState(false),[busy,wait]=useState(false),[error,fail]=useState(""),[notice,ok]=useState("");
 const endpoint="/api/admin/products?editor=1"+(inventory?"&inventory=1":"");
 useEffect(()=>{fetch(endpoint,{cache:"no-store"}).then(async r=>{
  if(!r.ok)throw Error();const data=await r.json();setDB(data);
  const params=new URLSearchParams(location.search);
  const item=data.products.find((x:any)=>x.id===params.get("id")||x.id===params.get("edit"));
  if(item)edit(editable(item));query(params.get("q")||"");
 }).catch(()=>fail("No se pudo abrir el catálogo. Verifica tu sesión y recarga."))},[endpoint]);
 useEffect(()=>{if(!dirty&&!busy)return;const warn=(e:BeforeUnloadEvent)=>{e.preventDefault();e.returnValue=""};
 const protect=(e:MouseEvent)=>{if(e.target instanceof Element&&e.target.closest('a:not([target="_blank"])')&&(busy||!confirm("¿Salir sin guardar?"))){e.preventDefault();e.stopPropagation()}};
 window.addEventListener("beforeunload",warn);document.addEventListener("click",protect,true);
 return ()=>{window.removeEventListener("beforeunload",warn);document.removeEventListener("click",protect,true)}},[dirty,busy]);
 if(!db)return <div className={card}>{error||"Cargando catálogo…"}</div>;
 const can=(s:string)=>db.admin||db.permissions?.includes(s);
 const stock=can("inventory.manage"),manage=inventory?stock:can("products.manage");
 const title=inventory?"Inventario":"Productos";
 function open(x:any){edit(x?editable(x):null);mark(false);fail("");ok("");window.scrollTo(0,0)}
 function change(values:any){edit({...p,...values});mark(true);ok("")}
 function patch(group:string,index:number,values?:any){change({[group]:values?p[group].map((x:any,i:number)=>i===index?{...x,...values}:x):p[group].filter((_:any,i:number)=>i!==index)})}
 async function upload(files:File[]){
  if(!files.length)return;
  wait(true);fail("");
  try{
   const images=[...p.images];
   for(const f of files){
    if(f.size>4000000||!/^image\/(png|jpeg|webp)$/.test(f.type))throw Error("Usa JPG, PNG o WebP de hasta 4 MB.");
    const form=new FormData();form.append("file",f);form.append("sku",p.sku||"producto");
    const r=await fetch("/api/upload",{method:"POST",body:form});
    if(!r.ok)throw Error("Error al subir la imagen. Vuelve a intentarlo.");
    images.push({url:(await r.json()).url,alt:p.name});
   }
   change({images});
  }catch(e:any){fail(e.message)}finally{wait(false)}
 }
 async function save(e:React.FormEvent){
  e.preventDefault();if(!manage||busy)return;
  wait(true);fail("");ok("");
  try{
   const payload={...p,slug:p.slug||normalize(p.name+"-"+p.sku).replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,""),
    price:net(p.final,p.sku,p.price),variants:p.variants.map((v:any)=>({...v,price:net(v.final,p.sku,v.price)}))};
   const r=await fetch(endpoint,{method:inventory?"PATCH":p.id?"PUT":"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)});
   const data=await r.json();if(!r.ok){fail(data.error||"Verifica tu sesión.");return}
   setDB({...db,products:[data,...db.products.filter((x:any)=>x.id!==data.id)]});edit(editable(data));mark(false);ok("Cambios guardados");go(0);
  }catch{fail("No se pudo confirmar el guardado. Verifica la conexión.")}finally{wait(false)}
 }
 const wrap="mx-auto max-w-7xl text-sm text-slate-900 [&_h2]:text-base [&_h2]:font-bold [&_button]:cursor-pointer";
 if(!p){
  const all:any[]=db.products;
  const groups:Record<string,(x:any)=>boolean>={"Todos":()=>true,"Publicados":x=>x.status==="PUBLISHED","Stock bajo":x=>tracked(x.sku)&&units(x)>0&&units(x)<=x.lowStockAlert,"Agotados":x=>tracked(x.sku)&&units(x)<=0};
  const tabs:Record<string,(x:any)=>boolean>={...groups,"Borradores":x=>x.status==="DRAFT","Archivados":x=>x.status==="ARCHIVED","En campaña":x=>!!campaignRate(x.sku),"Sin control automático":x=>!tracked(x.sku)};
  const words=normalize(q.trim()).split(/\s+/);
  const list=all.filter(x=>{
   const line=normalize([x.name,x.sku,x.brand.name,...x.variants.flatMap((v:any)=>[v.name,v.sku])].join(" "));
   return (!category||category===x.categoryId)&&tabs[filter](x)&&words.every(w=>line.includes(w))
  });
  if(sort)list.sort((a,b)=>sort==="az"?a.name.localeCompare(b.name,"es"):sort==="stock"?units(a)-units(b):sort==="low"?from(a)-from(b):from(b)-from(a));
  const start=page*25;
  return <div className={wrap+" space-y-5"}>
   <header className="flex flex-wrap items-center justify-between gap-3"><h1 className="text-2xl font-bold tracking-tight">{title}</h1>
    {!inventory&&manage&&<button className={primary} onClick={()=>open({name:"",unit:"unidad",sku:"",stock:0,status:"DRAFT",lowStockAlert:5,brandId:"",categoryId:"",variants:[],specs:[],images:[]})}><Plus size={17}/>Agregar producto</button>}
   </header>
   <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{Object.entries(groups).map(([name,test])=><button key={name} aria-pressed={filter===name} onClick={()=>{tab(name);go(0);query("");cat("")}} className={panel+" p-4 text-left hover:border-cyan-600 "+(filter===name?"ring-2 ring-cyan-600":"")}><span className="font-medium text-slate-600">{name}</span><b className={"mt-1 block text-2xl "+(name==="Agotados"?"text-rose-700":name==="Stock bajo"?"text-amber-700":"")}>{all.filter(test).length}</b></button>)}</div>
   <section className={panel+" overflow-hidden"}>
    <div className="grid gap-2 p-4 sm:grid-cols-2 xl:grid-cols-[2fr_1fr_1fr_1fr]">
     <label className="relative"><Search className="absolute top-2.5 left-3 text-slate-400" size={17}/><input type="search" aria-label="Buscar productos" placeholder="Nombre, SKU, marca o color" className={field+" pl-10"} value={q} onChange={e=>{query(e.target.value);go(0)}}/></label>
     <select aria-label="Estado" className={field} value={filter} onChange={e=>{tab(e.target.value);go(0)}}>{Object.keys(tabs).map(t=><option key={t}>{t}</option>)}</select>
     <select aria-label="Categoría" className={field} value={category} onChange={e=>{cat(e.target.value);go(0)}}><option value="">Todas las categorías</option>{options(db.categories)}</select>
     <select aria-label="Orden" className={field} value={sort} onChange={e=>{order(e.target.value);go(0)}}><option value="">Última edición</option><option value="az">Nombre A–Z</option><option value="stock">Menor stock</option><option value="low">Menor precio</option><option value="high">Mayor precio</option></select>
    </div>
    <div className="hidden grid-cols-[minmax(0,1fr)_110px_140px_125px_90px] bg-slate-50 px-4 py-3 text-xs font-semibold text-slate-600 lg:grid"><span>Producto</span><span>Estado</span><span>Precio final</span><span>Inventario</span><span>Acción</span></div>
    {list.slice(start,start+25).map(x=><button key={x.id} className="grid w-full grid-cols-2 items-center gap-y-2 border-t border-slate-100 px-4 py-3 text-left hover:bg-cyan-50/60 lg:grid-cols-[minmax(0,1fr)_110px_140px_125px_90px]" onClick={()=>open(x)}>
     <span className="col-span-2 flex min-w-0 items-center gap-3 pr-3 lg:col-span-1">{x.images[0]?<img loading="lazy" src={x.images[0].url} alt="" className="size-12 rounded-lg border border-slate-100 object-contain"/>:<Box className="size-10 text-slate-400"/>}<span className="min-w-0"><b className="line-clamp-2">{x.name}</b><small className="text-slate-500">{x.sku} · {x.brand.name}{live(x).length?" · "+live(x).length+" variantes":""}</small></span></span>
     <span className={"w-fit rounded-full px-2 py-1 text-xs font-medium "+(x.status==="PUBLISHED"?"bg-emerald-100 text-emerald-900":"bg-slate-100")}>{states[x.status]}</span>
     <span className="font-medium">{from(x)?(live(x).length?"Desde ":"")+cop(from(x)):"Consultar"}</span>
     <span className={tracked(x.sku)&&units(x)<=x.lowStockAlert?"text-rose-700":""}>{units(x)} uds.{!tracked(x.sku)&&<small className="block">Referencia</small>}</span>
     <span className="font-semibold text-cyan-800">{manage?inventory?"Ajustar":"Editar":"Ver"} →</span>
    </button>)}
    {!list.length&&<p className="p-8 text-center">Sin resultados. Prueba con otro nombre o filtro.</p>}
    <footer className="flex items-center justify-between border-t border-slate-100 p-4"><span>{list.length?start+1:0}–{Math.min(start+25,list.length)} de {list.length}</span><div className="flex gap-2"><button className={btn} disabled={!page} aria-label="Anterior" onClick={()=>go(page-1)}><ChevronLeft size={16}/></button><button className={btn} disabled={start+25>=list.length} aria-label="Siguiente" onClick={()=>{go(page+1);window.scrollTo(0,0)}}><ChevronRight size={16}/></button></div></footer>
   </section>
  </div>
 }

 const sub=db.categories.find((x:any)=>x.id===p.categoryId)?.subcategories||[];
 const back=()=>{if(!dirty||confirm("¿Descartar cambios?"))open(null)};
 const input=(key:string,label:string,attrs:any={})=><Label title={label}><input className={field} value={p[key]??""} onChange={e=>change({[key]:e.target.value})} {...attrs}/></Label>;
 const qty={type:"number",min:0,required:true,disabled:!stock};
 const money={type:"number",min:1,step:1};
 const separate=live(p).length&&live(p).every((v:any)=>!shared(v.sku));
 return <form className={wrap+" space-y-4 pb-12"} onSubmit={save}>
  <header className="flex flex-wrap items-center gap-3"><button className={btn} type="button" disabled={busy} onClick={back}><ArrowLeft size={16}/>{title}</button><h1 className="flex-1 text-xl font-bold">{p.name||"Nuevo producto"}</h1>
   {p.id&&db.products.some((x:any)=>x.id===p.id&&x.status==="PUBLISHED")&&<a href={"/productos/"+p.slug} target="_blank" rel="noopener" className={btn}>Ver en tienda <ArrowUpRight size={16}/></a>}</header>
  <fieldset disabled={!manage||busy} className="grid min-w-0 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_300px]">
   <div className="min-w-0 space-y-4">
    {!inventory&&<>
     <section className={card}><h2>Información del producto</h2>
      {input("name","Nombre",{required:true})}
      <Label title="Descripción"><textarea rows={5} className={field} value={p.description||""} onChange={e=>change({description:e.target.value})}/></Label>
      <div className="grid gap-3 sm:grid-cols-2">{input("sku","Código SKU",{required:true,readOnly:!!p.id,pattern:p.id?undefined:"[A-Za-z0-9_\\-]+"})}{input("unit","Unidad de venta",{required:true})}</div>
     </section>
     <section className={card}><h2>Precio de venta</h2>
      {input("final",p.variants.length?"Precio base en COP · IVA incluido":"Precio final en COP · IVA incluido",{...money,min:0,placeholder:"Por consultar"})}
      {campaignRate(p.sku)>0&&<p className="rounded-lg bg-cyan-50 p-3">Campaña del {campaignRate(p.sku)}% aplicada al precio final. Antes de descuento {cop(price(net(p.final,p.sku,p.price)))}</p>}
      {quoteOnly(p.sku)&&<p>Esta referencia requiere cotización aunque tenga precio.</p>}
      {!!p.variants.length&&<><p>En tienda se cobra el precio de cada variante. El precio base sirve para asignar un valor común.</p><button type="button" className={btn} disabled={!+p.final} onClick={()=>change({variants:p.variants.map((v:any)=>({...v,final:p.final}))})}>Aplicar {cop(p.final)} a todas las variantes</button></>}
     </section>
    </>}
    <section className={card}><h2>Inventario y variantes</h2>
     {!tracked(p.sku)&&<p className="rounded-lg bg-amber-50 p-3">Cantidad de referencia. Las ventas de este SKU no descuentan inventario automáticamente.</p>}
     <div className="grid grid-cols-2 gap-3">{separate?<div>Unidades activas<b className="block text-2xl">{units(p)}</b></div>:input("stock",p.variants.length?"Stock compartido":"Existencias",qty)}{input("lowStockAlert","Alerta de stock bajo",qty)}</div>
     {p.variants.map((v:any,i:number)=><div key={v.id||i} className="space-y-3 border-t border-slate-200 pt-3">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-[1.5fr_1fr_1fr]">
       <Label title={v.id?v.sku:"Variante"}><input required readOnly={inventory||!!v.id&&p.sku==="WT-ANDES-7H-12"} className={field} value={v.name} onChange={e=>patch("variants",i,{name:e.target.value})}/></Label>
       {!inventory&&<Label title="Precio final COP"><input className={field} {...money} required min={v.price!=null&&+v.price===0?0:1} value={v.final} onChange={e=>patch("variants",i,{final:e.target.value})}/></Label>}
       {shared(v.sku)?<span>Compartido</span>:<Label title="Unidades"><input className={field} {...qty} value={v.stock} onChange={e=>patch("variants",i,{stock:e.target.value})}/></Label>}
      </div>
      {!inventory?<div className="flex items-center gap-3"><label className="flex gap-2"><input type="checkbox" checked={v.active} onChange={e=>patch("variants",i,{active:e.target.checked})}/>Activa</label>
       {!v.id&&<><input className={field} placeholder="SKU único" required value={v.sku} onChange={e=>patch("variants",i,{sku:e.target.value})}/><button type="button" aria-label="Quitar variante" onClick={()=>patch("variants",i)}><Trash2 size={17}/></button></>}</div>:!v.active&&<small>Inactiva</small>}
     </div>)}
     {!inventory&&p.sku!=="WT-ANDES-7H-12"&&<button type="button" className={btn} onClick={()=>change({variants:[...p.variants,{active:true,name:"",sku:p.sku+(p.variants.some((v:any)=>shared(v.sku))?"-COLOR-":"-")+(p.variants.length+1),stock:0,final:p.final}]})}><Plus size={16}/>Añadir variante</button>}
     {stock&&input("reason","Motivo del ajuste",{placeholder:"Ej. Entrada de mercancía",maxLength:300})}
    </section>
    {!inventory&&<>
     <section className={card}><h2>Imágenes</h2>
      <p>La primera imagen es la portada del catálogo. Algunas fichas usan galerías especiales.</p>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">{p.images.map((img:any,i:number)=><div className="space-y-2" key={i}>
       <img alt={img.alt||p.name} className="aspect-square w-full rounded-lg bg-slate-50 object-contain" src={img.url}/>
       <input className={field} placeholder="Texto alternativo" aria-label="Texto alternativo" value={img.alt||""} onChange={e=>patch("images",i,{alt:e.target.value})}/>
       <div className="flex gap-2"><button type="button" className={btn} disabled={!i} onClick={()=>change({images:[img,...p.images.filter((_:any,j:number)=>j!==i)]})}>{i?"Usar portada":"Portada"}</button><button type="button" aria-label="Quitar foto" onClick={()=>patch("images",i)}><Trash2 size={16}/></button></div>
      </div>)}</div>
      <Label title="Subir imágenes · JPG, PNG o WebP hasta 4 MB"><input type="file" className={field} multiple accept="image/png,image/jpeg,image/webp" onChange={e=>{upload(Array.from(e.target.files||[]));e.target.value=""}}/></Label>
     </section>
     <section className={card}><h2>Ficha técnica</h2>{p.specs.map((s:any,i:number)=><div key={i} className="flex gap-2">
      {["key","value"].map((k,j)=><input required key={k} aria-label={j?"Valor":"Característica"} className={field} placeholder={j?"100 m":"Longitud"} value={s[k]} onChange={e=>patch("specs",i,{[k]:e.target.value})}/>)}
      <button type="button" aria-label="Quitar dato" onClick={()=>patch("specs",i)}><Trash2 size={16}/></button></div>)}
      <button type="button" className={btn} onClick={()=>change({specs:[...p.specs,{key:"",value:""}]})}><Plus size={16}/>Añadir característica</button>
     </section>
    </>}
   </div>
   <aside className="space-y-4">
    <section className={card}><h2>Resumen</h2><p>{p.sku} · {units(p)} uds.</p><b className="block text-2xl">{live(p).length?"Desde ":""}{live(p).length?cop(Math.min(...live(p).map((v:any)=>+v.final))):+p.final?cop(p.final):"Consultar"}</b>
     {!inventory&&<><Label title="Visibilidad"><select className={field} value={p.status} onChange={e=>change({status:e.target.value})}>{Object.entries(states).map(([k,s])=><option key={k} value={k}>{s}</option>)}</select></Label>
      <label className="flex gap-2"><input type="checkbox" checked={!!p.featured} onChange={e=>change({featured:e.target.checked})}/>Destacar producto</label></>}
    </section>
    {!inventory&&<section className={card}><h2>Organización</h2>
    <Label title="Marca"><select required className={field} value={p.brandId} onChange={e=>change({brandId:e.target.value})}><option value="">Elegir marca</option>{options(db.brands)}</select></Label>
    <Label title="Categoría"><select required className={field} value={p.categoryId} onChange={e=>change({categoryId:e.target.value,subcategoryId:null})}><option value="">Elegir categoría</option>{options(db.categories)}</select></Label>
    <Label title="Subcategoría"><select className={field} value={p.subcategoryId||""} onChange={e=>change({subcategoryId:e.target.value})}><option value="">Ninguna</option>{options(sub)}</select></Label>
    </section>}
   </aside>
  </fieldset>
  <footer className={panel+" sticky bottom-2 z-10 flex flex-wrap items-center gap-3 p-3 shadow-lg"}><span aria-live="polite" className={"mr-auto font-semibold "+(error?"text-rose-700":"text-cyan-900")}>{error||notice||(busy?"Procesando…":dirty?"Cambios sin guardar":manage?"Sin cambios":"Solo lectura")}</span>
   <button type="button" className={btn} disabled={busy} onClick={back}>{dirty?"Descartar":"Volver"}</button>
   {manage&&<button className={primary} disabled={!dirty||busy}>Guardar cambios</button>}
  </footer>
 </form>
}
