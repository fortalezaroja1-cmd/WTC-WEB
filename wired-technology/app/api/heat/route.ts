import {prisma} from "@/lib/db";
import {NextRequest} from "next/server";
const bad=()=>new Response(null,{status:400});
export async function POST(req:NextRequest){
 if(req.headers.get("origin")!=="https://"+req.headers.get("host")||!req.headers.get("content-type")?.startsWith("application/json")||Number(req.headers.get("content-length"))>2048)return bad();
 try{
  const raw=await req.text();if(raw.length>2048)return bad();
  const {path,device,cells}=JSON.parse(raw);
  if(typeof path!=="string"||path.length>200||!/^\/(?:productos(?:\/[a-z0-9-]+)?|categorias\/[a-z0-9-]+)?$/.test(path)||!["mobile","desktop"].includes(device)||!Array.isArray(cells)||!cells.length||cells.length>32)return bad();
  const data=[];
  for(const token of cells){
   if(typeof token!=="string"||!/^(?:view|depth:[1-4]|(?:add|buy|button|link|nav|other):(?:1?\d):(?:[1-3]?\d))$/.test(token))return bad();
   const [kind,x,y]=token.split(":");
   data.push({kind,x:Number(x||0),y:Number(y||0)});
  }
  const [section,slug]=path.slice(1).split("/");
  if(slug&&!(section==="productos"?await prisma.product.findFirst({where:{slug,status:"PUBLISHED"},select:{id:true}}):await prisma.category.findFirst({where:{slug,active:true},select:{id:true}}))&&path!=="/productos/alambre-aluminio-12")return bad();
  await prisma.$executeRaw`
   insert into wired_metrics.heat(day,path,device,kind,x,y,hits)
   select (now() at time zone 'America/Bogota')::date,${path},${device},kind,x,y,count(*)
   from jsonb_to_recordset(${JSON.stringify(data)}::jsonb) as t(kind text,x smallint,y smallint)
   group by kind,x,y order by kind,x,y
   on conflict(day,path,device,kind,x,y) do update set hits=heat.hits+excluded.hits`;
  return new Response(null,{status:204});
 }catch{return bad()}
}
