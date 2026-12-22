"use client";
import {useRef,useState,useEffect} from "react";
import {Gamepad2,X} from "lucide-react";
import {play} from "@/lib/arcade";

export function Arcade({rate,award,won,remove,preview}:{rate:number;award:(proof:string)=>void;won:boolean;remove:()=>void;preview:boolean}){
 const modal=useRef<HTMLDialogElement>(null);
 const dial=useRef<HTMLDivElement>(null);
 const motion=useRef<Animation|null>(null);
 const [mode,setMode]=useState("");
 const [moves,setMoves]=useState<number[]>([]);
 const [waiting,wait]=useState(false);
 const [status,setStatus]=useState("");
 const [start,setStart]=useState("");
 const [spinning,spin]=useState(false);
 const current=useRef(0);
 const state=play(moves);
 useEffect(()=>()=>{current.current++;motion.current?.cancel()},[]);
 async function send(data:object){
  if(preview){
   const sector=Math.floor(Math.random()*6);
   return {sector,start:"demo",proof:sector%2&&"mode" in data&&data.mode==="wheel"?null:"demo"};
  }
  const res=await fetch("/api/arcade",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({rate,...data})});
  if(!res.ok)throw Error();
  return res.json();
 }
 function reset(){
  current.current++;motion.current?.cancel();motion.current=null;setMode("");setStatus("");setMoves([]);spin(false);wait(false);setStart("");
 }
 async function begin(game:string){
  reset();const n=current.current;
  setMode(game);wait(true);spin(game==="wheel");
  try{
   const response=await send({mode:game});
   if(current.current!==n)return;
   if(game==="wheel"){
    const sector=response.sector;
    if(!Number.isInteger(sector)||sector<0||sector>5||!!response.proof!==(sector%2===0))throw Error();
    const node=dial.current;
    if(!node)throw Error();
    const from=Number(node.dataset.angle||0);
    const end=330-sector*60;
    const delta=(end-from+360)%360;
    const reduced=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const animation=node.animate([{transform:"rotate("+from+"deg)"},{transform:"rotate("+(from+2160+delta)+"deg)"}],{duration:reduced?0:1650,easing:"cubic-bezier(.12,.44,.2,1)"});
    motion.current=animation;
    await animation.finished;
    if(n!==current.current)return;
    node.style.transform="rotate("+end+"deg)";
    node.dataset.angle=String(end);
    spin(false);wait(false);
    if(response.proof){award(response.proof);setStatus("¡Ganaste! Aplicamos tu "+rate+"%.")}
    else setStatus("Esta vez salió la X. No hay bono.");
    return;
   }
   setStart(response.start);wait(false);
  }catch{if(current.current===n){spin(false);wait(false);setStatus("No pudimos iniciar. Intenta de nuevo.")}}
 }
 async function finish(data:object){
  const n=current.current;wait(true);
  try{
   const r=await send({mode,start,...data});
   if(n!==current.current)return;
   award(r.proof);setStatus("¡Ganaste! Aplicamos tu "+rate+"%.");
  }catch{if(n===current.current)setStatus("No se pudo validar el reto. Vuelve a jugar.")}
  finally{if(n===current.current)wait(false)}
 }
 function mark(i:number){
  if(waiting||status||state.board[i]||!start)return;
  const next=[...moves,i], result=play(next).result;
  setMoves(next);
  if(result==="X")void finish({moves:next});
  else if(result)setStatus(result==="draw"?"Empate. Necesitas ganar para obtener el bono.":"Ganó Wired. Esta vez no hay bono.");
 }
 const cyan={color:"#021426",background:"#65f6ff"};
 const button="w-full rounded-xl px-3 py-3 font-bold text-sm";
 return <>
 <button type="button" className={button+" flex items-center justify-center gap-2"} style={cyan} onClick={()=>{if(won){remove();return}reset();modal.current?.showModal()}}><Gamepad2 size={20}/>{won?"Quitar bono":"Juega por el "+rate+"% · Ruleta o triqui"}</button>
 <dialog ref={modal} onClose={reset} onClick={e=>e.stopPropagation()} aria-label="Reto Wired" className="m-auto rounded-3xl backdrop:bg-black/80" style={{width:"min(92vw,390px)",maxHeight:"90dvh",overflowY:"auto",color:"white",background:"radial-gradient(ellipse at top,#103656,#030b17 76%)",border:"1px solid #258eac",padding:22,boxShadow:"0 0 60px #04dfff30"}}>
 <div className="flex items-center justify-between"><b style={{letterSpacing:3,color:"#65f6ff",fontSize:12}}>WIRED / {preview?"DEMO":"RETO"}</b><button type="button" aria-label="Cerrar juego" className="p-2" onClick={()=>modal.current?.close()}><X/></button></div>
 <div className="text-center">
 <p className="text-2xl font-bold">{!mode?"Juega por el "+rate+"%":mode==="triki"?"Triqui · Intermedio":"Ruleta de la suerte"}</p>
 {!mode?<div className="mt-4 grid gap-3">
 <button type="button" className={button} style={cyan} onClick={()=>begin("wheel")}>Girar la ruleta<span className="block font-normal">50 % de probabilidad de ganar por giro</span></button>
 <button type="button" className={button} style={{background:"#123154",border:"1px solid #66eaff"}} onClick={()=>begin("triki")}>Triqui contra Wired<span className="block font-normal">Haz tres en línea antes que la máquina</span></button>
 <p className="text-xs">Puedes volver a jugar. Tu regalo sigue disponible.</p></div>
 :mode==="triki"?<>
 <p className="mt-2 text-sm">Tú juegas con X · Wired con O</p>
 <div className="mx-auto my-5 grid max-w-[260px] grid-cols-3 gap-2">{state.board.map((s,i)=><button type="button" key={i} disabled={!!s||waiting||!!status} aria-label={"Casilla "+(i+1)+" "+(s||"libre")} onClick={()=>mark(i)} style={{aspectRatio:"1",background:state.row?.includes(i)?"#125d70":"#0c2038",border:"1px solid #29587a",fontSize:36,fontWeight:900,color:s==="X"?"#62f5ff":"#fff"}} className="rounded-xl">{s}</button>)}</div>
 </>:<>
 <p className="mt-1 text-sm">El giro se detiene solo. Tres casillas dan bono y tres quedan sin premio.</p>
 <div className="relative mx-auto my-6" style={{width:214,height:214}}>
 <div style={{position:"absolute",zIndex:2,top:-12,left:94,borderTop:"29px solid #fff",borderInline:"13px solid transparent",filter:"drop-shadow(0 2px 5px #021628)"}}/>
 <div ref={dial} className="relative h-full w-full rounded-full" style={{border:"4px solid #71efff",background:"repeating-conic-gradient(#006cca 0deg 60deg,#122338 60deg 120deg)",boxShadow:"0 0 28px #00cbff66"}}>
 {Array.from({length:6},(_,i)=><b key={i} style={{position:"absolute",left:74,top:89,width:58,fontSize:19,transform:"rotate("+(i*60+30)+"deg) translateY(-70px)",color:i%2?"#91a5bc":"white"}}>{i%2?"×":rate+"%"}</b>)}
 <span className="absolute inset-0 m-auto grid h-14 w-14 place-items-center rounded-full text-xl font-black" style={cyan}>W</span></div></div>

 </>}
 <div aria-live="polite" className="my-3 text-base font-bold" style={{color:"#83faff"}}>{spinning?"Girando…":waiting?"Un momento…":status}</div>
 {status&&(won?<button type="button" className={button} style={cyan} onClick={()=>modal.current?.close()}>Continuar con mi bono</button>:<button type="button" className={button} style={cyan} onClick={()=>begin(mode)}>Volver a jugar</button>)}
 {mode&&!won&&!waiting&&<button type="button" className="mt-3 p-2 text-sm underline" onClick={reset}>Cambiar de juego</button>}
 </div></dialog></>
}
