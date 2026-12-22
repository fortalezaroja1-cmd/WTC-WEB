import {ticket,verify} from "@/lib/arcade-server";
import {hit,play} from "@/lib/arcade";
import {activeRewards} from "@/lib/rewards";
import {NextResponse as R} from "next/server";
export async function POST(req:Request){
 const invalid=()=>R.json({error:"Vuelve a iniciar el reto."},{status:400});
 try{
  const {mode,rate,start,moves,ms}=await req.json();
  if(!activeRewards()||!["wheel","triki"].includes(mode)||![10,15,20].includes(rate))return invalid();
  if(start===undefined)return R.json({start:ticket(mode,rate)});
  const session=verify(start,mode,rate);
  if(!session)return invalid();
  if(mode==="wheel"){
   if(!Number.isInteger(ms)||!hit(ms)||ms>session.age+100||session.age-ms>5000)return invalid();
  }else if(!Array.isArray(moves)||moves.length<3||moves.length>5||play(moves.slice(0,-1)).result||play(moves).result!=="X")return invalid();
  return R.json({proof:ticket("win",rate,session.id)});
 }catch{return invalid()}
}
