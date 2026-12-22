"use client";
import {useEffect} from "react";
import {usePathname} from "next/navigation";
export const HEAT_KEY="wt_heat_v1";
export function Heat({active}:{active:boolean}){
 const path=usePathname();
 useEffect(()=>{
  if(!active||!/^\/(?:productos(?:\/[a-z0-9-]+)?|categorias\/[a-z0-9-]+)?$/.test(path))return;
  const device=innerWidth<768?"mobile":"desktop";
  const cells:string[]=["view"];
  let depth=0,count=0,last=0;
  function flush(){
   if(!cells.length)return;
   const batch=cells.splice(0,32);
   try{
    if(localStorage.getItem(HEAT_KEY)!=="accepted")return;
    void fetch("/api/heat",{method:"POST",body:JSON.stringify({path,device,cells:batch}),credentials:"omit",referrerPolicy:"no-referrer",keepalive:true,headers:{"Content-Type":"application/json"}}).catch(()=>{});
   }catch{}
  }
  function scroll(){
   if(location.pathname!==path)return;
   const d=Math.min(4,Math.floor(4*(scrollY+innerHeight+2)/Math.max(innerHeight,document.documentElement.scrollHeight)));
   while(depth<d)cells.push("depth:"+(++depth));
  }
  function click(e:MouseEvent){
   const el=e.target;
   if(location.pathname!==path||!e.isTrusted||!e.detail||!(el instanceof Element)||el.closest('input,textarea,select,form,[contenteditable],[role="dialog"],[data-private]')||count>=80||Date.now()-last<100)return;
   last=Date.now();count++;
   const x=Math.max(0,Math.min(19,Math.floor(20*e.clientX/document.documentElement.clientWidth)));
   const y=Math.max(0,Math.min(39,Math.floor(40*e.pageY/document.documentElement.scrollHeight)));
   const action=el.closest("button,a")?.textContent?.toLowerCase()||"";
   const kind=/agregar|añadir|sumar/.test(action)?"add":/comprar|pagar|finalizar/.test(action)?"buy":el.closest("header,nav")?"nav":el.closest("a")?"link":el.closest("button")?"button":"other";
   cells.push(kind+":"+x+":"+y);
   if(cells.length>=24)flush();
  }
  const timer=setInterval(flush,8000),initial=setTimeout(scroll,1200);
  const hide=()=>{if(document.hidden)flush()};
  window.addEventListener("scroll",scroll,{passive:true});document.addEventListener("click",click,true);
  window.addEventListener("pagehide",flush);document.addEventListener("visibilitychange",hide);
  return ()=>{clearInterval(timer);clearTimeout(initial);window.removeEventListener("scroll",scroll);document.removeEventListener("click",click,true);window.removeEventListener("pagehide",flush);document.removeEventListener("visibilitychange",hide);flush()};
 },[path,active]);
 return null;
}
