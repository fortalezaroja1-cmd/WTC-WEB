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
type Line={name:string;sku:string;qty:number;total:number};
type Destination={pickup:boolean;office:boolean;city:string;rural?:boolean;address?:string;barrio?:string};
export function freight(dest:Destination,items:Line[]){
 const pending=(label:string)=>({amount:0,estimate:0,quoted:false,label});
 const free=(label:string)=>({amount:0,estimate:0,quoted:true,label});
 if(dest.pickup)return free("Recogida en Wired");
 if(items.some(p=>freeKit(p.sku)))return free("Combo · envío gratis para todo el pedido");
 const paid=items.filter(p=>!/^WT-(?:C9H-AL-100|ALUMINIO-12)(?:-COLOR-|$)/.test(p.sku));
 if(items.length&&!paid.length)return free("Envío incluido");
 const key=normalize(dest.city);
 if(!key)return pending("Indica el municipio");
 if(!dest.office&&(dest.rural||/\b(vereda|vda|corregimiento|rural|finca|trocha|kilometro|km)\b/.test(normalize([dest.address,dest.barrio,dest.city].join(" ")))))return pending("Destino rural · por cotizar");
 const zone=byCity.get(aliases[key]||key);
 if(!zone)return pending("Cobertura por confirmar");
 return {amount:zone.rate,estimate:zone.rate,quoted:true,label:zone.name+" · "+(dest.office?"Oficina":"Urbano")};
}
