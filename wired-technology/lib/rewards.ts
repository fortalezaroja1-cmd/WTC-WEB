export const liveRewards = false;
export const campaign = "wired-dic26";
export const gifts = [
 {id:"multi",name:"Multitoma",goal:250000,stock:0},
 {id:"ext",name:"Extensión",goal:400000,stock:0},
];
export const limits = [100000,250000,400000];
export const cap = 20000;
export const wholeOrder = false;
export function rewardFor(amount:number, cheapest:number, choice:string) {
 const rate=amount>=limits[2]?20:amount>=limits[1]?15:amount>=limits[0]?10:0;
 const gift=gifts.find(g=>g.id===choice&&amount>=g.goal);
 const bonus=choice==="bonus"&&rate>0;
 const discount=bonus?Math.min(cap,Math.round((wholeOrder?amount:cheapest)*rate/100)):0;
 const label=gift?gift.name+" de regalo · $0":bonus?"Bono "+rate+"% · −$"+discount.toLocaleString("es-CO"):"";
 return {id:gift?.id||(bonus?"bonus":""),gift,rate,discount,label,net:amount-discount};
}
export function activeRewards(){return liveRewards&&Date.now()<Date.parse("2027-01-01T00:00:00-05:00")}
