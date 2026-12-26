import {NextRequest} from "next/server";
import {configured,signed,receive} from "@/lib/mp-checkout";
export async function POST(req:NextRequest){
 if(!configured)return new Response(null,{status:503});
 const id=req.nextUrl.searchParams.get("data.id")||"";
 if(!signed(id,req.headers))return new Response(null,{status:401});
 const body=await req.json().catch(()=>null);
 if(body?.type!=="payment"||String(body.data?.id)!==id||body.live_mode===false)return new Response(null,{status:200});
 try{await receive(id);return new Response(null,{status:200})}
 catch{return new Response(null,{status:503})}
}
