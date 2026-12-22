import {kitFor,componentsFor} from "@/lib/combos";
import {ImageResponse} from "next/og";
import sharp from "sharp";
import path from "node:path";
import {readFile} from "node:fs/promises";
import {prisma} from "@/lib/db";
import {rolls} from "@/lib/rolls";
import {GET as studio} from "@/app/api/galeria/[id]/[slide]/route";

export const runtime="nodejs";
const headers={"Cache-Control":"public, max-age=3600, s-maxage=86400, stale-while-revalidate=3600"};
const jpg=(buf:Buffer)=>new Response(new Uint8Array(buf),{headers:{...headers,"Content-Type":"image/jpeg"}});
async function photo(url:string,req:Request){
  const match=url.match(/^\/api\/galeria\/(wired-\d+|wt-f[pv]-\d+)\/(\d)/);
  if(match){
    const response=await studio(req,{params:Promise.resolve({id:match[1],slide:match[2]})});
    if(response.status===200)return Buffer.from(await response.arrayBuffer());
  }
  if(/^\/products\/[\w./-]+$/.test(url.split("?")[0])&&!url.includes(".."))
    return readFile(path.join(process.cwd(),"public",url.split("?")[0]));
  if(url.startsWith("https://klfomayggscumxevsfgp.supabase.co/storage/v1/object/public/products/")){
    const response=await fetch(url,{redirect:"error",signal:AbortSignal.timeout(9000)});
    if(response.ok)return Buffer.from(await response.arrayBuffer());
  }
  throw Error("Origen no disponible");
}

export async function GET(req:Request,{params}:{params:Promise<{slug:string;view:string}>}){
 const {slug,view}=await params;
 if(!/^[0-4]$/.test(view))return new Response(null,{status:404});
 const i=Number(view),roll=rolls.find(r=>r.slug===slug);
 if(roll&&i<4){
   const file=roll.amount?await readFile(path.join(process.cwd(),"public/ferreteria/roll-nine.jpg")):await readFile(path.join(process.cwd(),"public/ferreteria/roll-al-colores.jpg"));
   const source=sharp(file),m=await source.metadata(),w=Math.floor(m.width!/2),h=Math.floor(m.height!/2);
   return jpg(await source.extract({left:(i%2)*w+3,top:Math.floor(i/2)*h+3,width:w-6,height:h-6}).jpeg({quality:94}).toBuffer());
 }
 const p=roll?null:await prisma.product.findFirst({where:{slug,status:"PUBLISHED"},select:{
  sku:true,name:true,unit:true,description:true,brand:{select:{name:true}},category:{select:{name:true}},
  variants:{where:{active:true},select:{name:true},take:6},specs:{orderBy:{order:"asc"},take:4,select:{key:true,value:true}},
  images:{orderBy:{order:"asc"},take:1,select:{url:true}}
 }});
 if(!p&&!roll)return new Response(null,{status:404});
 const name=roll?.name||p!.name;
 const sku=roll?.sku||p!.sku;
 const kit=kitFor(sku);
 if(kit&&i<2){
   let file:Buffer;
   if(sku==="WT-FP-0007"){
     const unit=await sharp(await photo(p!.images[0].url,req)).resize(230,300,{fit:"contain",background:"#fff"}).jpeg().toBuffer();
     file=await sharp({create:{width:960,height:960,channels:3,background:"#edf3f6"}}).composite(Array.from({length:12},(_,n)=>({input:unit,left:5+240*(n%4),top:10+320*Math.floor(n/4)}))).jpeg({quality:92}).toBuffer();
   }else file=await readFile([path.join(process.cwd(),"public/ferreteria/kit-1.jpg"),path.join(process.cwd(),"public/ferreteria/kit-2.jpg"),path.join(process.cwd(),"public/ferreteria/kit-3.jpg"),path.join(process.cwd(),"public/ferreteria/kit-4.jpg"),path.join(process.cwd(),"public/ferreteria/kit-5.jpg"),path.join(process.cwd(),"public/ferreteria/kit-6.jpg")][Number(sku.slice(-1))-1]);
   if(i===0)return jpg(file);
   return jpg(await sharp(file).resize(1400,1400).extract({left:220,top:400,width:960,height:960}).jpeg({quality:92}).toBuffer());
 }
 if(i===1&&p?.images[0]){
   try{
     const buffer=await photo(p.images[0].url,req);
     return jpg(await sharp(buffer).rotate().resize(1370,1370,{fit:"cover"}).extract({left:205,top:205,width:960,height:960}).flatten({background:"#fff"}).jpeg({quality:94}).toBuffer());
   }catch{console.warn("Detalle sin foto",sku)}
 }
 const variants=p?.variants.map(v=>v.name)||[];
 const specs=p?.specs.map(s=>s.key+" · "+s.value).filter(t=>t.length<90)||[];
 const tag=kit&&i===2?"CONTENIDO DEL COMBO":kit&&i===3?"TU COMBO":roll?"FICHA DE REFERENCIA":["PRODUCTO","REFERENCIA","FICHA TÉCNICA",variants.length?"PRESENTACIONES":"DESCRIPCIÓN","ENTREGA"][i];
 const parts=componentsFor(sku).map(part=>part.qty+" × "+part.name);
 const lines=kit&&i===2?parts.slice(0,5):kit&&i===3?(parts.length>5?parts.slice(5):[kit.title,"Las cantidades se multiplican por combo.","Confirma la presentación con Wired."]):roll?(roll.amount?["Calibre 12 · 9 hilos en aleación","100 metros por rollo","Verde, blanco, negro y rojo","Sin certificación RETIE · Venta pendiente"]:["Aluminio · Calibre 12","Rojo, blanco y negro","Presentación y precio por confirmar","Envío incluido"]):
 i===4?["Recoge en Wired sin flete ni recargo","Domicilio o retiro en oficina según cobertura","Contraentrega con 4 % de recargo fuera de Wired"]:
 i===3?(variants.length?variants:[p!.description?.trim().slice(0,245)||p!.category.name,"Venta por "+p!.unit]):
 i===2?(specs.length?specs:[p!.category.name,p!.brand.name,"Unidad de venta · "+p!.unit]):
 [p!.brand.name,p!.category.name,sku];
 const dark=i===3||!!roll;
 const accent=dark?"#52eaff":"#00637a";
 const bg=dark?"#071825":"#edf6f8";
 return new ImageResponse(<div style={{display:"flex",flexDirection:"column",width:"100%",height:"100%",padding:68,background:bg,color:dark?"white":"#081824",fontFamily:"sans-serif"}}>
   <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",fontSize:30}}><b style={{fontSize:50}}>wired.</b><span>{sku}</span></div>
   <div style={{display:"flex",flex:1,flexDirection:"column",justifyContent:"center"}}>
    <div style={{display:"flex",fontSize:27,letterSpacing:4,color:accent}}>{tag}</div>
    <div style={{display:"flex",marginTop:28,marginBottom:30,fontSize:name.length>58?41:56,fontWeight:700,lineHeight:1.12}}>{name}</div>
    {lines.map((l,k)=><div key={k} style={{display:"flex",paddingTop:14,paddingBottom:14,borderTop:"1px solid "+(dark?"#285266":"#b9d3dc"),fontSize:l.length>100||lines.length>4?27:33,lineHeight:1.2}}>{l}</div>)}
   </div>
   <div style={{display:"flex",height:8,background:accent}}/>
 </div>,{width:960,height:960,headers});
}