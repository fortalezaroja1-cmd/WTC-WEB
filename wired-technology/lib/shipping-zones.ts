// Tarifas comerciales de Wired, en pesos por paquete urbano desde Bogotá.
const zones=[
 {name:"Bogotá",rate:12000,base:9000,cities:"Bogotá"},
 {name:"Sabana",rate:16000,base:10450,cities:"Soacha|Chía|Cota|Cajicá|Funza|Madrid|Mosquera|Zipaquirá|Facatativá|La Calera|Sibaté|Tocancipá|Gachancipá|Tenjo|Tabio|Sopó"},
 {name:"Ciudades principales",rate:22000,base:17830,cities:"Medellín|Cali|Barranquilla|Cartagena|Bucaramanga|Pereira|Manizales|Armenia|Ibagué|Tunja|Villavicencio|Cúcuta|Neiva|Santa Marta|Pasto|Montería|Valledupar|Popayán|Sincelejo"},
 {name:"Otras ciudades",rate:30000,base:25750,cities:"Bello|Buga|Caucasia|Dosquebradas|Duitama|Envigado|Florencia|Floridablanca|Fusagasugá|Girardot|Ipiales|Itagüí|Palmira|Riohacha|Sogamoso|Soledad|Yopal|Barrancabermeja|Rionegro|Piedecuesta|Girón|Sabaneta|Yumbo|Tuluá|Cartago|San Gil|Espinal|Melgar"}
];
export const shippingTowns=zones.flatMap(z=>z.cities.split("|"));
const normalize=(s:string)=>s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[.,]/g,"").trim().replace(/\s+/g," ");
const byCity=new Map(zones.flatMap(z=>z.cities.split("|").map(city=>[normalize(city),z] as const)));
const aliases:Record<string,string>={"bogota dc":"bogota","bogota d c":"bogota","santafe de bogota":"bogota","cartagena de indias":"cartagena","santiago de cali":"cali","san jose de cucuta":"cucuta","guadalajara de buga":"buga"};
export const rateMode=():"estimate"|"fixed"|"declared"=>"estimate";
type Line={name:string;sku:string;qty:number;total:number};
type Destination={pickup:boolean;office:boolean;city:string;rural?:boolean;address?:string;barrio?:string};
export function freight(dest:Destination,items:Line[]){
 const pending=(label:string)=>({amount:0,estimate:0,quoted:false,label});
 const free=(label:string)=>({amount:0,estimate:0,quoted:true,label});
 if(dest.pickup)return free("Recogida en Wired");
 const paid=items.filter(p=>!/^WT-(?:C9H-AL-100|ALUMINIO-12)(?:-COLOR-|$)/.test(p.sku));
 if(items.length&&!paid.length)return free("Envío incluido");
 const key=normalize(dest.city);
 if(!key)return pending("Indica el municipio");
 if(!dest.office&&(dest.rural||/\b(vereda|vda|corregimiento|rural|finca|trocha|kilometro|km)\b/.test(normalize([dest.address,dest.barrio,dest.city].join(" ")))))return pending("Destino rural · por cotizar");
 const zone=byCity.get(aliases[key]||key);
 if(!zone)return pending("Cobertura por confirmar");
 let rolls=0,units=0,value=0;
 for(const p of paid){
   const n=normalize(p.name);
   if(/^WT-FP-000[1-7]$/.test(p.sku)||/\b(lavaplatos|escalera|tubo|tuberia|carretilla|galon|cuñete|cunete|bulto|aerosoles?|compresor|andamio|sanitario|porcelana|inodoro|lavamanos|varilla|canaleta|soldador inversor)\b/.test(n))return pending("Manejo especial · por cotizar");
   if(/^WT-(?:AL-|C7H-|DUP-|NC-)/.test(p.sku)||/\b(rollos?|alambre|cable|duplex|encauchetado)\b/.test(n))rolls+=p.qty;
   else units+=p.qty;
   value+=p.total;
 }
 if(rolls>(dest.office?10:5)||units>10||value>1000000)return pending("Pedido grande · por cotizar");
 const estimate=rateMode()==="declared"?zone.base+Math.ceil(value/100):zone.rate;
 const quoted=rateMode()!=="estimate";
 return {amount:quoted?estimate:0,estimate,quoted,label:zone.name+" · "+(dest.office?"Oficina":"Urbano")};
}
