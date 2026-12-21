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
const local:Record<string,string>={"wired-0":"https://klfomayggscumxevsfgp.supabase.co/storage/v1/object/public/products/WT-BOMB-20W/1788203386273.jpeg","wired-1":"https://klfomayggscumxevsfgp.supabase.co/storage/v1/object/public/products/WT-BOMB-30W/1788203541914.jpeg","wired-2":"https://klfomayggscumxevsfgp.supabase.co/storage/v1/object/public/products/WT-BOMB-40W/1788203403409.jpeg","wired-3":"https://klfomayggscumxevsfgp.supabase.co/storage/v1/object/public/products/WT-BOMB-50W/1788203646304.jpeg","wired-4":"https://klfomayggscumxevsfgp.supabase.co/storage/v1/object/public/products/WT-BOMB-9W/1788203364969.jpeg","wired-5":"https://klfomayggscumxevsfgp.supabase.co/storage/v1/object/public/products/WT-BRK-15A/1788203063110.jpeg","wired-6":"https://klfomayggscumxevsfgp.supabase.co/storage/v1/object/public/products/WT-BRK-20A/1788202948542.jpeg","wired-7":"https://klfomayggscumxevsfgp.supabase.co/storage/v1/object/public/products/WT-BRK-30A/1788202934953.jpeg","wired-8":"https://klfomayggscumxevsfgp.supabase.co/storage/v1/object/public/products/WT-BRK-40A/1788202883647.jpeg","wired-9":"https://klfomayggscumxevsfgp.supabase.co/storage/v1/object/public/products/WT-BRK-50A/1788202895705.jpeg","wired-10":"https://klfomayggscumxevsfgp.supabase.co/storage/v1/object/public/products/WT-CAJA-2X4/1788202844187.jpeg","wired-11":"https://klfomayggscumxevsfgp.supabase.co/storage/v1/object/public/products/WT-CAJA-4X4/1788202802210.jpeg","wired-12":"https://klfomayggscumxevsfgp.supabase.co/storage/v1/object/public/products/WT-CAJA-OCT/1788202857651.jpeg","wired-13":"https://klfomayggscumxevsfgp.supabase.co/storage/v1/object/public/products/WT-CAPUCH/1786468388534.webp","wired-14":"https://klfomayggscumxevsfgp.supabase.co/storage/v1/object/public/products/WT-CINTA/1786467865505.jpeg","wired-15":"https://klfomayggscumxevsfgp.supabase.co/storage/v1/object/public/products/WT-CINTA/1786467475242.png","wired-16":"https://klfomayggscumxevsfgp.supabase.co/storage/v1/object/public/products/WT-CURVA-12/1788202691333.jpeg","wired-17":"https://klfomayggscumxevsfgp.supabase.co/storage/v1/object/public/products/WT-CURVA-34/1786467924585.jpeg","wired-18":"https://klfomayggscumxevsfgp.supabase.co/storage/v1/object/public/products/WT-INT-1/1788203141047.jpeg","wired-19":"https://klfomayggscumxevsfgp.supabase.co/storage/v1/object/public/products/WT-INT-2/1788203112452.jpeg","wired-20":"https://klfomayggscumxevsfgp.supabase.co/storage/v1/object/public/products/WT-INT-3/1788202967946.jpeg","wired-21":"https://klfomayggscumxevsfgp.supabase.co/storage/v1/object/public/products/WT-MED-MONO/1786473256204.jpeg","wired-22":"https://klfomayggscumxevsfgp.supabase.co/storage/v1/object/public/products/WT-PAN-I12W/1788204295443.jpeg","wired-23":"https://klfomayggscumxevsfgp.supabase.co/storage/v1/object/public/products/WT-PAN-I18W/1796053644537-catalog.png","wired-24":"https://klfomayggscumxevsfgp.supabase.co/storage/v1/object/public/products/WT-PAN-I24W/1788203573774.jpeg","wired-25":"https://klfomayggscumxevsfgp.supabase.co/storage/v1/object/public/products/WT-PAN-I3W/1788203187476.jpeg","wired-26":"https://klfomayggscumxevsfgp.supabase.co/storage/v1/object/public/products/WT-PAN-I6W/1788203424961.jpeg","wired-27":"https://klfomayggscumxevsfgp.supabase.co/storage/v1/object/public/products/WT-PAN-I9W/1788203478640.jpeg","wired-28":"https://klfomayggscumxevsfgp.supabase.co/storage/v1/object/public/products/WT-PAN-S12W/1788204138596.jpeg","wired-29":"https://klfomayggscumxevsfgp.supabase.co/storage/v1/object/public/products/WT-PAN-S18W/1788203256167.jpeg","wired-30":"https://klfomayggscumxevsfgp.supabase.co/storage/v1/object/public/products/WT-PAN-S24W/1788203300296.jpeg","wired-31":"https://klfomayggscumxevsfgp.supabase.co/storage/v1/object/public/products/WT-PAN-S6W/1788203836792.jpeg","wired-32":"https://klfomayggscumxevsfgp.supabase.co/storage/v1/object/public/products/WT-PLAF-E27/1788204253311.jpeg","wired-33":"https://klfomayggscumxevsfgp.supabase.co/storage/v1/object/public/products/WT-PLAF-POL/1788203166766.jpeg","wired-34":"https://klfomayggscumxevsfgp.supabase.co/storage/v1/object/public/products/WT-TAB-2C/1788202716434.jpeg","wired-35":"https://klfomayggscumxevsfgp.supabase.co/storage/v1/object/public/products/WT-TAB-4C/1786468343351.webp","wired-36":"https://klfomayggscumxevsfgp.supabase.co/storage/v1/object/public/products/WT-TAB-6C/1788202732839.jpeg","wired-37":"https://klfomayggscumxevsfgp.supabase.co/storage/v1/object/public/products/WT-TAB-8C/1788202778714.jpeg","wired-38":"https://klfomayggscumxevsfgp.supabase.co/storage/v1/object/public/products/WT-TOMA-DB/1786468584494.png","wired-39":"https://klfomayggscumxevsfgp.supabase.co/storage/v1/object/public/products/WT-TOMA-INT/1788203089469.jpeg"};
const shots:Record<string,number>={"wired-4":6,"wired-5":7,"wired-6":7,"wired-7":7,"wired-8":7,"wired-9":7,"wired-22":0,"wired-23":5,"wired-24":0,"wired-25":0,"wired-26":0,"wired-27":0,"wired-28":1,"wired-29":1,"wired-30":1,"wired-31":1,"wt-fp-0037":0,"wt-fp-0047":4,"wt-fv-0410":1,"wt-fv-0411":0,"wt-fv-0412":2,"wt-fv-0413":3,"wt-fv-0414":2,"wt-fv-0415":3,"wt-fv-0416":0,"wt-fv-0417":1};
const mercury=new Set(["wt-fv-0008","wt-fv-0009","wt-fv-0010","wt-fv-0011","wt-fv-0012","wt-fv-0016","wt-fp-0020","wt-fv-0021","wt-fv-0022","wt-fp-0024","wt-fv-0025","wt-fv-0028","wt-fv-0029","wt-fv-0030","wt-fv-0031","wt-fv-0032","wt-fv-0033","wt-fp-0034","wt-fp-0035","wt-fp-0037","wt-fv-0038","wt-fv-0039","wt-fv-0040","wt-fv-0041","wt-fv-0042","wt-fp-0043","wt-fv-0045","wt-fv-0046","wt-fp-0047","wt-fv-0048","wt-fv-0049","wt-fp-0050","wt-fv-0051","wt-fp-0052","wt-fv-0053","wt-fv-0054","wt-fv-0055","wt-fv-0056","wt-fv-0057","wt-fv-0058","wt-fp-0059","wt-fv-0060","wt-fp-0061","wt-fp-0062","wt-fv-0063","wt-fp-0064","wt-fp-0065","wt-fp-0066","wt-fp-0069","wt-fv-0070","wt-fv-0071","wt-fv-0072","wt-fv-0075","wt-fv-0077","wt-fv-0410","wt-fv-0411","wt-fv-0412","wt-fv-0413","wt-fv-0414","wt-fv-0415","wt-fv-0416","wt-fv-0417"]);
async function image(id:string, url?:string) {
  if (!url) {
    const panel=generated[id];
    if(panel == null) throw Error("missing");
    const sheet = sharp(await readFile(path.join(process.cwd(),"public/ferreteria/estudio.jpg")));
    const meta=await sheet.metadata();
    const w=Math.floor((meta.width||0)/2),h=Math.floor((meta.height||0)/2);
    return sheet.extract({left:(panel%2)*w+3,top:Math.floor(panel/2)*h+3,width:w-6,height:h-6});
  }
  const r=await fetch(local[id]||root+url,{redirect:"error",signal:AbortSignal.timeout(12000),next:{revalidate:604800}});
  if(!r.ok) throw Error("source "+r.status);
  const buf=Buffer.from(await r.arrayBuffer());
  if(buf.length>12582912) throw Error("size");
  return sharp(buf,{limitInputPixels:40000000}).rotate();
}
const boots:Record<string,number>={"wt-fv-0407":0,"wt-fv-0076":1,"wt-fv-0408":2,"wt-fv-0270":3};
async function panel(name:string,k:number,size=960){
  const data=name==="paneles"?await readFile(path.join(process.cwd(),"public/ferreteria/paneles.jpg")):
    name==="electrico"?await readFile(path.join(process.cwd(),"public/ferreteria/electrico.jpg")):
    name==="botas"?await readFile(path.join(process.cwd(),"public/ferreteria/botas.jpg")):
    name==="lateral"?await readFile(path.join(process.cwd(),"public/ferreteria/lateral.jpg")):
    await readFile(path.join(process.cwd(),"public/ferreteria/fondos.jpg"));
  const img=sharp(data),meta=await img.metadata(),w=Math.floor(meta.width!/2),h=Math.floor(meta.height!/2);
  return img.extract({left:(k%2)*w+4,top:Math.floor(k/2)*h+4,width:w-8,height:h-8}).resize(size,size,{fit:name==="fondos"?"cover":"contain",background:"#ffffff"}).jpeg({quality:94}).toBuffer();
}
async function compose(id:string,i:number,url:string){
  const shot=shots[id];
  if(shot!=null){
    const photo=await panel(shot<4?"paneles":"electrico",shot%4);
    return sharp(photo).modulate({saturation:shot<4 ? 0.12 : 1,brightness:i===1?1.07:1}).jpeg({quality:94}).toBuffer();
  }
  if(boots[id]!=null)return panel(i%2?"lateral":"botas",boots[id]);
  if(id==="wt-fp-0001")return sharp(await readFile(path.join(process.cwd(),"public/ferreteria/combo.jpg"))).resize(960,960,{fit:"contain",background:"#fff"}).jpeg({quality:94}).toBuffer();
  // Preserve light housings, thin conductors and the original antialiasing.
  // Only images with genuine transparency can be placed on a textured set.
  const src=await image(id,url);
  const size=i===1?852:790;
  const {data,info}=await src.resize(size,size,{fit:"inside"}).toColourspace("srgb").ensureAlpha().raw().toBuffer({resolveWithObject:true});
  const {width:w,height:h}=info, left=Math.floor((960-w)/2),top=Math.floor((960-h)/2);
  let transparent=0, white=0;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    if(x>0 && y>0 && x<w-1 && y<h-1)continue;
    const p=4*(y*w+x);
    if(data[p+3]<10)transparent++;
    if(Math.min(data[p],data[p+1],data[p+2])>243)white++;
  }
  const perimeter=2*w+2*h-4;
  const cutout=transparent>.86*perimeter;
  const item=await sharp(data,{raw:{width:w,height:h,channels:4}}).png().toBuffer();
  if(!cutout){
    // Preserve opaque product details. Extend just the outside edges of real scenes.
    if(white>.78*perimeter){
      // Low-contrast photographic surface. Multiply continuously instead of
      // removing white pixels, so white housings and fine wires stay intact.
      const surface=await sharp(await panel("fondos",Number(id.replace(/\D/g,""))%4))
        .modulate({saturation:0.2}).blur(5).linear(.14,218).png().toBuffer();
      return sharp(surface).composite([{input:item,left,top,blend:"multiply"}])
        .jpeg({quality:94,chromaSubsampling:"4:4:4"}).toBuffer();
    }
    const original=await sharp(item).flatten({background:"#fff"}).resize(960,960,{fit:"inside"}).png().toBuffer({resolveWithObject:true});
    const dx=960-original.info.width,dy=960-original.info.height;
    if(!dx&&!dy)return sharp(original.data).jpeg({quality:94}).toBuffer();
    const x=Math.floor(dx/2),y=Math.floor(dy/2);
    const extended=await sharp(original.data).extend({extendWith:"copy",left:x,right:dx-x,top:y,bottom:dy-y}).png().toBuffer();
    const crisp=await sharp(extended).removeAlpha().raw().toBuffer();
    const soft=await sharp(extended).blur(25).removeAlpha().raw().toBuffer();
    for(let row=0;row<960;row++)for(let col=0;col<960;col++){
      const distance=Math.max(x-col,y-row,col-x-original.info.width+1,row-y-original.info.height+1);
      if(distance<=0)continue;
      const a=Math.min(1,distance/45);
      for(let ch=0;ch<3;ch++){
        const offset=3*(960*row+col)+ch;
        crisp[offset]=Math.round(crisp[offset]*(1-a)+soft[offset]*a);
      }
    }
    return sharp(crisp,{raw:{width:960,height:960,channels:3}}).jpeg({quality:94}).toBuffer();
  }
  const key=Number(id.replace(/\D/g,""))%4;
  const bg=local[id]||mercury.has(id)?await sharp(await readFile(path.join(process.cwd(),"public/ferreteria/pizarra.jpg"))).resize(960,960).modulate({saturation:0.1}).jpeg().toBuffer():await panel("fondos",key);
  const alpha=Buffer.alloc((w+100)*(h+100));
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    alpha[(y+50)*(w+100)+x+50]=Math.round(data[(y*w+x)*4+3]*.19);
  }
  const shadow=await sharp(alpha,{raw:{width:w+100,height:h+100,channels:1}}).blur(19).greyscale().raw().toBuffer();
  const rgba=Buffer.alloc((w+100)*(h+100)*4);
  for(let p=0;p<alpha.length;p++)rgba[p*4+3]=shadow[p];
  const shade=await sharp(rgba,{raw:{width:w+100,height:h+100,channels:4}}).png().toBuffer();
  return sharp(bg).composite([{input:shade,left:left-46,top:top-32},{input:item,left,top}]).jpeg({quality:93}).toBuffer();
}
export async function GET(req:Request,{params}:{params:Promise<{id:string;slide:string}>}) {
  const {id,slide}=await params;
  if(!/^wired-\d{1,2}$/.test(id)&&(!/^wt-f[pv]-\d{4}$/.test(id)||!products[id])||(!products[id]&&!local[id])||local[id]&&slide!=="0"||!/^\d$/.test(slide)||Number(slide)>4)return new Response(null,{status:404});
  const x=products[id], i=Number(slide);
  const studio = local[id] || x.p[i] || x.p[0];
  try {
    if(i<2 || x.p[i]) {
    const photo=await compose(id,i,studio).catch(async e=>{
      console.error("Fondo",id,String(e));
      return (await image(id,studio)).resize(960,960,{fit:"contain",background:"#f5f9fb"}).jpeg({quality:92}).toBuffer();
    });
    return new Response(new Uint8Array(photo),{headers:{...headers,"Content-Type":"image/jpeg"}});
    }
    const ref=id.toUpperCase();
    const dark=i===3;
    const title=i===2?x.n:i===3?(x.f?"Elige tu variante":x.d?"Qué incluye":"Tu referencia"): "Entrega y recogida";
    const info=i===2?[x.c,x.b,ref].filter(Boolean):i===3?(x.d?[x.d]:[x.n,x.f?"Confirma con Wired la opción y su precio antes de pedir.":"Usa el código "+ref+" para consultar disponibilidad."]):["Domicilio o retiro en oficina","Recogida en Wired sin flete","Confirma la cobertura para tu municipio."];
    const measure=x.n.match(/\b\d+(?:[.,/]\d+)?(?:\s*(?:x|×)\s*\d+(?:[.,/]\d+)?)*\s*(?:mm|cm|metros?|mts?|m|pulgadas?|oz|kg|ml|litros?)\b/gi)?.slice(0,2).join(" × ");
    const design = new ImageResponse(<div style={{width:"100%",height:"100%",display:"flex",flexDirection:"column",background:dark?"#071421":"#edf6fa",color:dark?"white":"#071421",padding:65,fontFamily:"sans-serif"}}>
      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",fontSize:30}}><b style={{fontSize:51}}>wired.</b><span>{ref}</span></div>
      <div style={{display:"flex",flex:1,flexDirection:"column",justifyContent:"center"}}>
        <div style={{display:"flex",fontSize:26,letterSpacing:4,color:dark?"#35e5ff":"#006584",marginBottom:30}}>{i===2?"FICHA DE PRODUCTO":i===3?"DETALLES":"ENVÍOS"}</div>
        <div style={{display:"flex",fontSize:title.length>58?44:62,fontWeight:700,lineHeight:1.09}}>{title}</div>
        {i===2&&measure&&<div style={{display:"flex",marginTop:40,alignItems:"center",justifyContent:"center",borderLeft:"5px solid #007fa0",borderRight:"5px solid #007fa0",fontSize:measure.length>24?31:44,color:"#006584"}}>— {measure} —</div>}
        {info.filter(line=>line!==ref).map((line,k)=><div key={k} style={{display:"flex",fontSize:line.length>300?23:line.length>130?28:35,marginTop:26,lineHeight:1.18}}>{line}</div>)}
      </div>
      <div style={{display:"flex",height:8,background:dark?"#35e5ff":"#006584"}}/>
    </div>,{width:960,height:960,headers});
    const card=await sharp(Buffer.from(await design.arrayBuffer())).webp({quality:91}).toBuffer();
    return new Response(new Uint8Array(card),{headers:{...headers,"Content-Type":"image/webp"}});
  } catch (err) {console.error("Galería",id,slide,String(err));if(studio)return Response.redirect(local[id]||root+studio,302);return new Response("Imagen no disponible",{status:502,headers:{"Cache-Control":"no-store"}})}
}