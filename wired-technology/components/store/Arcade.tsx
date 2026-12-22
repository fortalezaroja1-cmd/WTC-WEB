"use client";
import {useRef,useState,useEffect} from "react";
import {Gamepad2,X} from "lucide-react";
import {hit,period,play} from "@/lib/arcade";

export function Arcade({rate,award,won,remove,preview}:{rate:number;award:(proof:string)=>void;won:boolean;remove:()=>void;preview:boolean}){
 const modal=useRef<HTMLDialogElement>(null);
 const dial=useRef<HTMLDivElement>(null);
 const startTime=useRef(0);
 const [mode,setMode]=useState("");
 const [moves,setMoves]=useState<number[]>([]);
 const [waiting,wait]=useState(false);
 const [status,setStatus]=useState("");
 const [start,setStart]=useState("");
 const [spinning,spin]=useState(false);
 const current=useRef(0);
 const state=play(moves);
 useEffect(()=>{
  if(!spinning)return;
  let frame=0;
  function tick(){
   const ms=performance.now()-startTime.current;
   if(dial.current)dial.current.style.transform="rotate("+ms*360/period+"deg)";
   frame=requestAnimationFrame(tick);
  }
  tick();return ()=>cancelAnimationFrame(frame);
 },[spinning]);
 async function send(data:object){
  if(preview)return {start:"demo",proof:"demo"};
  const res=await fetch("/api/arcade",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({rate,...data})});
  if(!res.ok)throw Error();
  return res.json();
 }
 function reset(){
  current.current++;setMode("");setStatus("");setMoves([]);spin(false);wait(false);setStart("");
 }
 async function begin(game:string){
  reset();const n=current.current;
  setMode(game);wait(true);
  try{
   const response=await send({mode:game});
   if(current.current!==n)return;
   setStart(response.start);wait(false);
   if(game==="wheel"){startTime.current=performance.now();spin(true)}
  }catch{if(current.current===n){wait(false);setStatus("No pudimos iniciar. Intenta de nuevo.")}}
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
 function stop(){
  const ms=Math.floor(performance.now()-startTime.current);
  if(ms<800){spin(false);setStatus("Frenaste muy pronto. Espera un segundo.");return;}
  spin(false);
  if(dial.current)dial.current.style.transform="rotate("+ms*360/period+"deg)";
  if(hit(ms))void finish({ms});else setStatus("Caíste en la X. Esta vez no hay bono.");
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
 <p className="text-2xl font-bold">{!mode?"Juega por el "+rate+"%":mode==="triki"?"Triqui · Intermedio":"Frena en el azul"}</p>
 {!mode?<div className="mt-4 grid gap-3">
 <button type="button" className={button} style={cyan} onClick={()=>begin("wheel")}>Ruleta de precisión<span className="block font-normal">Detén el giro en el sector del bono</span></button>
 <button type="button" className={button} style={{background:"#123154",border:"1px solid #66eaff"}} onClick={()=>begin("triki")}>Triqui contra Wired<span className="block font-normal">Haz tres en línea antes que la máquina</span></button>
 <p className="text-xs">Solo ganas si superas el reto. Puedes volver a jugar. Tu regalo sigue disponible.</p></div>
 :mode==="triki"?<>
 <p className="mt-2 text-sm">Tú juegas con X · Wired con O</p>
 <div className="mx-auto my-5 grid max-w-[260px] grid-cols-3 gap-2">{state.board.map((s,i)=><button type="button" key={i} disabled={!!s||waiting||!!status} aria-label={"Casilla "+(i+1)+" "+(s||"libre")} onClick={()=>mark(i)} style={{aspectRatio:"1",background:state.row?.includes(i)?"#125d70":"#0c2038",border:"1px solid #29587a",fontSize:36,fontWeight:900,color:s==="X"?"#62f5ff":"#fff"}} className="rounded-xl">{s}</button>)}</div>
 </>:<>
 <p className="mt-1 text-sm">Espera un segundo y frena cuando el porcentaje pase bajo la flecha. La X no da premio.</p>
 <div className="relative mx-auto my-6" style={{width:214,height:214}}>
 <div style={{position:"absolute",zIndex:2,top:-12,left:94,borderTop:"29px solid #fff",borderInline:"13px solid transparent",filter:"drop-shadow(0 2px 5px #021628)"}}/>
 <div ref={dial} className="relative h-full w-full rounded-full" style={{border:"4px solid #71efff",background:"repeating-conic-gradient(#006cca 0deg 60deg,#122338 60deg 120deg)",boxShadow:"0 0 28px #00cbff66"}}>
 {Array.from({length:6},(_,i)=><b key={i} style={{position:"absolute",left:74,top:89,width:58,fontSize:19,transform:"rotate("+(i*60+30)+"deg) translateY(-70px)",color:i%2?"#91a5bc":"white"}}>{i%2?"×":rate+"%"}</b>)}
 <span className="absolute inset-0 m-auto grid h-14 w-14 place-items-center rounded-full text-xl font-black" style={cyan}>W</span></div></div>
 {spinning&&<button type="button" className={button} style={cyan} onClick={stop}>Frenar</button>}
 </>}
 <div aria-live="polite" className="my-3 text-base font-bold" style={{color:"#83faff"}}>{waiting?"Un momento…":status}</div>
 {status&&(won?<button type="button" className={button} style={cyan} onClick={()=>modal.current?.close()}>Continuar con mi bono</button>:<button type="button" className={button} style={cyan} onClick={()=>begin(mode)}>Volver a jugar</button>)}
 {mode&&!won&&!waiting&&<button type="button" className="mt-3 p-2 text-sm underline" onClick={reset}>Cambiar de juego</button>}
 </div></dialog></>
}
