export const liveRewards = true;
export const campaign = "wired-dic26";
export const limits = [300000,500000,800000];
export const gifts = [
 {id:"duplex",name:"Extensión dúplex",goal:limits[0],stock:null as number|null},
 {id:"enc",name:"Extensión encauchetada",goal:limits[1],stock:null as number|null},
 {id:"multi",name:"Multitoma",goal:limits[2],stock:null as number|null},
];
export const cap=20000;
export const minimum=50000;
export const wheel=true;
export type Entry={price:number;name:string};
export function rewardFor(amount:number,lines:Entry[],choice:string) {
 const gift=gifts.find(g=>(choice===g.id||choice===g.id+"+bonus")&&amount>=g.goal);
 let rate=0, saving=0, target="";
 if(wheel)for(const line of lines){
  if(line.price<minimum)continue;
  const base=amount-line.price;
  const level=base>=limits[2]?20:base>=limits[1]?15:base>=limits[0]?10:0;
  const value=Math.min(cap,Math.round(line.price*level/100));
  if(value>saving||value===saving&&level>rate){rate=level;saving=value;target=line.name}
 }
 const bonus=(choice==="bonus"||gifts.some(g=>choice===g.id+"+bonus"))&&rate>0;
 const discount=bonus?saving:0;
 const label=[gift?gift.name+" de regalo · $0 · por confirmar":"",bonus?"Bono "+rate+"% · −$"+discount.toLocaleString("es-CO")+" en 1 × "+target:""].filter(Boolean).join(" · ");
 return {id:[gift?.id,bonus?"bonus":""].filter(Boolean).join("+"),gift,rate,discount,label,net:amount-discount,target};
}
export function activeRewards(){return liveRewards&&Date.now()<Date.parse("2027-01-01T00:00:00-05:00")}
