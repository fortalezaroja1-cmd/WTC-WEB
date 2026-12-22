// Tarifas comerciales de Wired, en pesos por paquete urbano desde Bogotá.
const zones=[
 {name:"Bogotá",rate:15000,cities:"Bogotá"},
 {name:"Sabana",rate:25000,cities:"Soacha|Chía|Cota|Cajicá|Funza|Madrid|Mosquera|Zipaquirá|Facatativá|La Calera|Sibaté|Tocancipá|Gachancipá|Tenjo|Tabio|Sopó"},
 {name:"Ciudades principales",rate:25000,cities:"Medellín|Cali|Barranquilla|Cartagena|Bucaramanga|Pereira|Manizales|Armenia|Ibagué|Tunja|Villavicencio|Cúcuta|Neiva|Santa Marta|Pasto|Montería|Valledupar|Popayán|Sincelejo"},
 {name:"Otras ciudades",rate:25000,cities:"Arauca|Inírida|Leticia|Mitú|Mocoa|Puerto Carreño|Quibdó|San Andrés|San José del Guaviare|Bello|Buga|Caucasia|Dosquebradas|Duitama|Envigado|Florencia|Floridablanca|Fusagasugá|Girardot|Ipiales|Itagüí|Palmira|Riohacha|Sogamoso|Soledad|Yopal|Barrancabermeja|Rionegro|Piedecuesta|Girón|Sabaneta|Yumbo|Tuluá|Cartago|San Gil|Espinal|Melgar"}
];
export const shippingTowns=Array.from(new Set(zones.flatMap(z=>z.cities.split("|"))));
const normalize=(s:string)=>s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[.,]/g,"").trim().replace(/\s+/g," ");
const byCity=new Map(zones.flatMap(z=>z.cities.split("|").map(city=>[normalize(city),z] as const)));
const aliases:Record<string,string>={"bogota dc":"bogota","bogota d c":"bogota","santafe de bogota":"bogota","cartagena de indias":"cartagena","santiago de cali":"cali","san jose de cucuta":"cucuta","guadalajara de buga":"buga"};
export const freeKit=(sku:string)=>/^WT-FP-000[1-7]$/.test(sku);
export const FREE_FROM=999900;
type Line={unit?:string;name:string;sku:string;qty:number;total:number};
type Destination={pickup:boolean;office:boolean;city:string;rural?:boolean;address?:string;barrio?:string};
export const includedRoll=(sku:string)=>/^WT-(?:ANDES-7H-12(?:-VE|-BL|-NE|-RO)?|ALUMINIO-12)(?:-COLOR-|$)/.test(sku);
function roll(p:Line){
 const unit=normalize(p.unit||"");
 if(/^(m|mt|metros?|mts)$/.test(unit))return false;
 return /rollo|bobina/.test(unit)||/\b(rollos?|bobinas?)\b/.test(normalize(p.name))||/^WT-(AL-|C7H-|NC-|DUP-)/.test(p.sku);
}
export function freight(dest:Destination,items:Line[],net=items.reduce((sum,p)=>sum+p.total,0)){
 const pending=(label:string)=>({amount:0,estimate:0,quoted:false,label});
 const free=(label:string)=>({amount:0,estimate:0,quoted:true,label});
 if(dest.pickup)return free("Recogida en Wired");
 if(net>=FREE_FROM)return free("Envío gratis desde $999.900");
 if(items.some(p=>freeKit(p.sku)))return free("Combo · envío gratis para todo el pedido");
 const paid=items.filter(p=>!includedRoll(p.sku));
 if(items.length&&!paid.length)return free("Envío incluido");
 const key=normalize(dest.city);
 if(!key)return pending("Indica el municipio");
 if(!dest.office&&(dest.rural||/\b(vereda|vda|corregimiento|rural|finca|trocha|kilometro|km)\b/.test(normalize([dest.address,dest.barrio,dest.city].join(" ")))))return pending("Destino rural · por cotizar");
 const zone=byCity.get(aliases[key]||key);
 if(!zone)return pending("Cobertura por confirmar");
 // Una unidad queda cubierta por la base. Priorizar el rollo de más valor.
 const rolls=paid.filter(roll);
 const primary=(rolls.length?rolls:paid).reduce((max,p)=>Math.max(max,p.total/p.qty),0);
 const extra=Math.max(0,paid.reduce((sum,p)=>sum+p.total,0)-primary);
 const tenths=zone.name==="Bogotá"?15:25;
 const increment=Math.round(extra*tenths/1000);
 const amount=zone.rate+increment;
 const count=rolls.reduce((n,p)=>n+p.qty,0);
 const label=zone.name+(dest.office?" · Oficina":" · Urbano")+(count?" · "+count+(count===1?" rollo":" rollos"):"")+(increment?" · Base $"+zone.rate.toLocaleString("es-CO")+" + $"+increment.toLocaleString("es-CO")+" ("+(tenths/10).toLocaleString("es-CO")+"% de adicionales)":"");
 return {amount,estimate:amount,quoted:true,label};
}
