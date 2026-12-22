import {NextResponse} from "next/server";
import {prisma} from "@/lib/db";
import {activeRewards,campaign,gifts} from "@/lib/rewards";
export const dynamic="force-dynamic";
export async function GET(){
 const available=activeRewards()?await Promise.all(gifts.map(async g=>g.stock===null||g.stock>0&&await prisma.order.count({where:{notes:{contains:JSON.stringify({rewardKey:campaign+"-"+g.id}).slice(1,-1)}}})<g.stock?g.id:"")):[];
 return NextResponse.json(available.filter(Boolean),{headers:{"Cache-Control":"no-store"}});
}
