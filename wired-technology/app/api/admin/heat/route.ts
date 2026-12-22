import {getSession} from "@/lib/auth";
import {prisma} from "@/lib/db";
import {NextRequest,NextResponse} from "next/server";
export async function GET(req:NextRequest){
 const session=await getSession();
 if(!session||(session.role!=="ADMIN"&&!session.permissions?.includes("dashboard.view")))return new Response(null,{status:403});
 const q=req.nextUrl.searchParams;
 const path=q.get("path")||"/",device=q.get("device")==="desktop"?"desktop":"mobile";
 const days=[1,7,30].includes(Number(q.get("days")))?Number(q.get("days")):7;
 const [routes,points]=await Promise.all([
  prisma.$queryRaw`select path,sum(hits)::float as n from wired_metrics.heat
   where day> (now() at time zone 'America/Bogota')::date-${days}::int and device=${device} and kind='view' group by path order by n desc`,
  prisma.$queryRaw`select kind,x,y,sum(hits)::float as n from wired_metrics.heat
   where day> (now() at time zone 'America/Bogota')::date-${days}::int and device=${device} and path=${path} group by kind,x,y`
 ]);
 return NextResponse.json({routes,points},{headers:{"Cache-Control":"private, no-store"}});
}