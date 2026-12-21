import { ImageResponse } from "next/og";
import sharp from "sharp";
import { readFile } from "node:fs/promises";
import path from "node:path";
import gallery from "@/lib/ferreteria.json";

export const runtime = "nodejs";
const root = "https://yjnplqaqnagulrrkynas.supabase.co/storage/v1/object/public/neguar-imagenes/productos/";
const headers = { "Cache-Control":"public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400" };
const generated: Record<string,number> = {"wt-fp-0374":0,"wt-fv-0375":1,"wt-fp-0501":3};
const products: Record<string,{n:string;c:string;b:string;d:string;f:boolean;p:string[]}> = gallery;
async function image(id:string, url?:string) {
  if (!url) {
    const panel=generated[id];
    if(panel == null) throw Error("missing");
    const sheet = sharp(await readFile(path.join(process.cwd(),"public/ferreteria/estudio.jpg")));
    const meta=await sheet.metadata();
    const w=Math.floor((meta.width||0)/2),h=Math.floor((meta.height||0)/2);
    return sheet.extract({left:(panel%2)*w+3,top:Math.floor(panel/2)*h+3,width:w-6,height:h-6});
  }
  const r=await fetch(root+url,{redirect:"error",signal:AbortSignal.timeout(9000),next:{revalidate:604800}});
  if(!r.ok) throw Error("source");
  const buf=Buffer.from(await r.arrayBuffer());
  if(buf.length>12582912) throw Error("size");
  return sharp(buf,{limitInputPixels:40000000}).rotate();
}
export async function GET(req:Request,{params}:{params:Promise<{id:string;slide:string}>}) {
  const {id,slide}=await params;
  if(!/^wt-f[pv]-\d{4}$/.test(id)||!products[id]||!/^\d$/.test(slide)||Number(slide)>4)return new Response(null,{status:404});
  const x=products[id], i=Number(slide);
  const studio = x.p[i] || x.p[0];
  try {
    const src=await image(id,studio);
    const photo=await src.flatten({background:"#fff"}).resize(960,960,{fit:"contain",background:"#fff"}).sharpen({sigma:0.65}).jpeg({quality:92}).toBuffer();
    if(!i || x.p[i]) return new Response(new Uint8Array(photo),{headers:{...headers,"Content-Type":"image/jpeg"}});
    if(i===1) {
      const detail=await sharp(photo).extract({left:150,top:150,width:660,height:660}).resize(900).webp({quality:91}).toBuffer();
      return new Response(new Uint8Array(detail),{headers:{...headers,"Content-Type":"image/webp"}});
    }
    const data="data:image/jpeg;base64,"+photo.toString("base64");
    const ref=id.toUpperCase();
    const dark=i===3;
    const title=i===2?x.n:i===3?(x.f?"Elige tu variante":x.d?"Qué incluye":"Tu referencia"): "Entrega y recogida";
    const info=i===2?[x.c,x.b,ref].filter(Boolean):i===3?(x.d?[x.d]:[x.n,x.f?"Confirma con Wired la opción y su precio antes de pedir.":"Usa el código "+ref+" para consultar disponibilidad."]):["Domicilio o retiro en oficina","Recogida en Wired sin flete","Confirma la cobertura para tu municipio."];
    const design = new ImageResponse(<div style={{width:"100%",height:"100%",display:"flex",flexDirection:"column",background:dark?"#182635":"#f2f5f7",color:dark?"white":"#182635",padding:54,fontFamily:"sans-serif"}}>
      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",height:68,fontSize:28}}><b style={{display:"flex",fontSize:52,letterSpacing:-3}}>wired<span style={{color:"#fa6412"}}>.</span></b><span>{ref}</span></div>
      <div style={{display:"flex",flex:1,flexDirection:i===2?"column":"row",alignItems:"center",justifyContent:"space-around"}}>
        <img width={i===2?460:370} height={i===2?460:370} src={data} style={{borderRadius:32}}/>
        <div style={{display:"flex",flexDirection:"column",width:i===2?830:440}}>
          <div style={{display:"flex",width:72,height:9,background:"#fa6412",marginBottom:24}}/>
          <div style={{display:"flex",fontSize:title.length>58?39:50,fontWeight:700,lineHeight:1.1}}>{title}</div>
          {info.map((line,k)=><div key={k} style={{display:"flex",fontSize:line.length>130?22:29,marginTop:18,lineHeight:1.22}}>{line}</div>)}
        </div>
      </div>
    </div>,{width:960,height:960,headers});
    const card=await sharp(Buffer.from(await design.arrayBuffer())).webp({quality:91}).toBuffer();
    return new Response(new Uint8Array(card),{headers:{...headers,"Content-Type":"image/webp"}});
  } catch (err) {console.error("Galería",id,slide,String(err));return new Response("Imagen no disponible",{status:502,headers:{"Cache-Control":"no-store"}})}
}