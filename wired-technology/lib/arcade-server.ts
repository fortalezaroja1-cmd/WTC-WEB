import {createHmac,randomUUID} from "node:crypto";
import {campaign} from "./rewards";
export function ticket(kind:string,level:number,id=randomUUID() as string){
 const secret=process.env.JWT_SECRET;
 if(!secret)throw Error("Arcade unavailable");
 const data=[campaign,kind,level,Date.now(),id].join(".");
 return data+"."+createHmac("sha256",secret).update("wired-arcade:"+data).digest("hex");
}
export function verify(value:unknown,kind:string,level:number){
 if(typeof value!=="string"||value.length>200)return null;
 const [c,k,r,t,id,s,...rest]=value.split(".");
 if(rest.length||!id||c!==campaign||k!==kind||r!==String(level)||!/^\d{13}$/.test(t)||!process.env.JWT_SECRET)return null;
 const age=Date.now()-Number(t);
 if(age<0||age>(kind==="win"?3600000:600000))return null;
 if(s!==createHmac("sha256",process.env.JWT_SECRET).update("wired-arcade:"+[c,k,r,t,id].join(".")).digest("hex"))return null;
 return {age,id};
}
