export const kits = [
 {sku:"WT-FP-0004",title:"Caja de herramientas Hogar",parts:[
 ["WT-FV-0320","1 caja plástica de 17″"],["WT-FV-0364","1 martillo de madera de 14 oz"],
 ["WT-FV-0329","1 destornillador de estría ¼ × 4″"],["WT-FV-0329","1 destornillador de pala ¼ × 4″"],
 ["WT-FP-0383","1 alicate de 8″"],["WT-FP-0384","1 pinza de 8″"],["WT-FV-0338","1 hombre solo de 10″ · mordaza recta"],
 ["WT-FV-0193","1 bisturí económico THOR"],["WT-FV-0314","1 probador de energía de 19 mm"],["WT-FV-0325","1 linterna recargable de 4 LED"]
 ]},
 {sku:"WT-FP-0006",title:"Lavaplatos completo",parts:[
 ["","1 lavaplatos con escurridor"],["WT-FP-0106","1 sifón en P de 1½″ × 1½″"],
 ["WT-FV-0096","1 canastilla para lavaplatos"],["WT-FV-0101","1 manguera de acople plástico"],
 ["WT-FV-0095","1 llave de lavaplatos"],["WT-FP-0093","1 cinta de teflón"]
 ]},
 {sku:"WT-FP-0001",title:"Dos pares de botas",parts:[["WT-FV-0076 WT-FV-0407 WT-FV-0408","1 par de botas de caucho · Par 1"],["WT-FV-0076 WT-FV-0407 WT-FV-0408","1 par de botas de caucho · Par 2"]]},
 {sku:"WT-FP-0002",title:"Amarras surtidas",parts:[["WT-FV-0363","24 amarras plásticas surtidas"]]},
 {sku:"WT-FP-0003",title:"Caja de aerosoles",parts:[["WT-FV-0077","24 aerosoles de 400 ml"]]},
 {sku:"WT-FP-0005",title:"Caja de discos de corte",parts:[["WT-FV-0075","100 discos de corte"]]},
 {sku:"WT-FP-0007",title:"Caja de Pega Tanques Brickell",parts:[["","12 unidades de Pega Tanques Brickell"]]}
];
export const kitFor=(sku:string)=>kits.find(k=>k.sku===sku);
export function componentsFor(sku:string,qty=1){
 return kitFor(sku)?.parts.map(([ids,label],i)=>{
   const space=label.indexOf(" ");
   return {id:sku+"-"+i,sku:ids.includes(" ")?null:ids||null,name:label.slice(space+1),qty:Number(label.slice(0,space))*qty};
 })||[];
}
export const kitCount=(sku:string,qty=1)=>componentsFor(sku,qty).reduce((a,b)=>a+b.qty,0)||qty;
export function kitCover(sku:string,slug:string){
 if(!kitFor(sku))return null;
 return sku.endsWith("7")?"/api/ficha/"+slug+"/0?kit=v1":"/ferreteria/kit-"+sku.slice(-1)+".jpg";
}
export function kitGallery(sku:string,slug:string){
 const cover=kitCover(sku,slug);
 return cover?[cover,...[1,2,3,4].map(i=>"/api/ficha/"+slug+"/"+i+"?kit=v1")]:null;
}
