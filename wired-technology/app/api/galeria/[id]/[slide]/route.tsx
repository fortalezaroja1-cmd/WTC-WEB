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
const boots:Record<string,number>={"wt-fv-0407":0,"wt-fv-0076":1,"wt-fv-0408":2,"wt-fv-0270":3};
async function panel(name:string,k:number,size=960){
  const data=name==="botas"?await readFile(path.join(process.cwd(),"public/ferreteria/botas.jpg")):
    name==="lateral"?await readFile(path.join(process.cwd(),"public/ferreteria/lateral.jpg")):
    await readFile(path.join(process.cwd(),"public/ferreteria/fondos.jpg"));
  const img=sharp(data),meta=await img.metadata(),w=Math.floor(meta.width!/2),h=Math.floor(meta.height!/2);
  return img.extract({left:(k%2)*w+4,top:Math.floor(k/2)*h+4,width:w-8,height:h-8}).resize(size,size).jpeg({quality:94}).toBuffer();
}
async function compose(id:string,i:number,url:string){
  if(boots[id]!=null)return panel(i%2?"lateral":"botas",boots[id]);
  if(id==="wt-fp-0001"){
    if(i!==1)return sharp(await readFile(path.join(process.cwd(),"public/ferreteria/combo.jpg"))).resize(960).jpeg({quality:94}).toBuffer();
    return sharp(await panel("fondos",0)).composite(await Promise.all([0,1,2].map(async k=>({input:await panel("lateral",k,308),left:12+k*314,top:326})))).jpeg({quality:94}).toBuffer();
  }
  const key=(Number(id.slice(-4))+i)%4;
  const bg=await panel("fondos",key);
  const src=await image(id,url);
  const size=i===1?850:790;
  const {data,info}=await src.resize(size,size,{fit:"inside"}).toColourspace("srgb").ensureAlpha().raw().toBuffer({resolveWithObject:true});
  const {width:w,height:h}=info, left=Math.floor((960-w)/2),top=Math.floor((960-h)/2);
  // Only neutral background pixels connected to the edge may fade.
  const seen=new Uint8Array(w*h),queue=new Int32Array(w*h);
  let end=0,edges=0;
  function add(p:number){
    if(seen[p])return;
    seen[p]=1;
    const a=4*p,m=Math.min(data[a],data[a+1],data[a+2]);
    if(data[a+3]<20||m>=225)queue[end++]=p;
  }
  for(let x=0;x<w;x++){add(x);add((h-1)*w+x)}
  for(let y=1;y<h-1;y++){add(y*w);add(y*w+w-1)}
  edges=end;
  for(let t=0;t<end;t++){
    const p=queue[t];
    if(p%w)add(p-1);if(p%w<w-1)add(p+1);if(p>=w)add(p-w);if(p<w*(h-1))add(p+w);
  }
  const clear=edges>0.94*(2*w+2*h-4)&&end>w*h*.15&&end<w*h*.92;
  if(clear)for(let t=0;t<end;t++){
    const a=queue[t]*4,m=Math.min(data[a],data[a+1],data[a+2]);
    data[a+3]=Math.round(data[a+3]*Math.max(0,(253-m)/29));
  }
  const item=await sharp(data,{raw:{width:w,height:h,channels:4}}).png().toBuffer();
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
  if(!/^wt-f[pv]-\d{4}$/.test(id)||!products[id]||!/^\d$/.test(slide)||Number(slide)>4)return new Response(null,{status:404});
  const x=products[id], i=Number(slide);
  const studio = x.p[i] || x.p[0];
  try {
    const photo=await compose(id,i,studio).catch(async e=>{
      console.error("Fondo",id,String(e));
      return (await image(id,studio)).resize(960,960,{fit:"contain",background:"#faf8f5"}).jpeg({quality:92}).toBuffer();
    });
    if(i<2 || x.p[i]) return new Response(new Uint8Array(photo),{headers:{...headers,"Content-Type":"image/jpeg"}});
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