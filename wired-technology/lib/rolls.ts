export const rolls=[
 {sku:"WT-ANDES-7H-12",slug:"cable-andes-7-hilos-12-100-m",name:"Cable Andes 7 hilos #12 · 100 m",colors:["Verde","Blanco","Negro","Rojo"],amount:160000,mode:"andes",description:"Cable Andes CCA de siete hilos calibre 12. Rollo de 100 m. Verde, blanco, negro y rojo. Envío incluido."},
 {sku:"WT-ALUMINIO-12",slug:"alambre-aluminio-12",name:"Alambre de aluminio #12",colors:["Rojo","Blanco","Negro"],amount:0,mode:"aluminio",description:"Alambre aluminio 12. Aluminio calibre 12. Aluminio número 12. Rojo, blanco y negro. Precio y presentación por confirmar."}
];
export type Roll=typeof rolls[number] & {prices?:Record<string,number>;info?:Array<{key:string;value:string}>;photos?:string[]};
export const rollImages=(roll:Roll)=>roll.photos?.length?roll.photos.map(url=>({url,alt:roll.name})):[0,1,2,3,4].map(i=>({url:"/api/ficha/"+roll.slug+"/"+i+(roll.mode==="aluminio"?"?v=colores1":""),alt:roll.name+" · "+(i===4?"Ficha":roll.colors[i]??"Detalle")}));
export const rollCatalog=rolls.filter(r=>r.mode==="aluminio").map(roll=>({...roll,id:roll.sku,brand:roll.amount?"Andes Cables":"Wired",category:"Cables y Alambres",price:0,unit:"rollo",hasVariants:false,totalStock:0,image:rollImages(roll)[0].url,images:rollImages(roll).map(i=>i.url)}));
