import {randomInt} from "node:crypto";
import {ticket,verify} from "@/lib/arcade-server";
import {play} from "@/lib/arcade";
import {activeRewards} from "@/lib/rewards";
import {NextResponse as R} from "next/server";
export async function POST(req:Request){
 const invalid=()=>R.json({error:"Vuelve a iniciar el reto."},{status:400});
 try{
  const {mode,rate,start,moves}=await req.json();
  if(!activeRewards()||!["wheel","triki"].includes(mode)||![10,15,20].includes(rate))return invalid();
  if(mode==="wheel"){
   if(start!==undefined)return invalid();
   const sector=randomInt(6);
   return R.json({sector,proof:sector%2===0?ticket("win",rate):null},{headers:{"Cache-Control":"no-store"}});
  }
  if(start===undefined)return R.json({start:ticket(mode,rate)});
  const session=verify(start,mode,rate);
  if(!session)return invalid();
  if(!Array.isArray(moves)||moves.length<3||moves.length>5||play(moves.slice(0,-1)).result||play(moves).result!=="X")return invalid();
  return R.json({proof:ticket("win",rate,session.id)});
 }catch{return invalid()}
}
