export const rolls=[
 {sku:"WT-C9H-AL-100",slug:"cable-9-hilos-aleacion-100-m",name:"Cable 9 hilos #12 en aleación · 100 m",colors:["Verde","Blanco","Negro","Rojo"],amount:160000,mode:"9-hilos",description:"Cable nueve hilos calibre 12. Cable 9hilos. Blanco, negro, verde y rojo. Referencia en revisión. Estamos verificando el alcance del certificado RETIE antes de habilitar la venta."},
 {sku:"WT-ALUMINIO-12",slug:"alambre-aluminio-12",name:"Alambre de aluminio #12",colors:["Rojo","Blanco","Negro"],amount:0,mode:"aluminio",description:"Alambre aluminio 12. Aluminio calibre 12. Aluminio número 12. Rojo, blanco y negro. Precio y presentación por confirmar."}
];
export type Roll=typeof rolls[number];
export const rollImages=(roll:Roll)=>[0,1,2,3,4].map(i=>({url:"/api/ficha/"+roll.slug+"/"+i+(roll.mode==="aluminio"?"?v=colores1":""),alt:roll.name+" · "+(i===4?"Ficha":roll.colors[i]??"Detalle")}));
export const rollCatalog=rolls.map(roll=>({...roll,id:roll.sku,brand:"Wired",category:"Cables y Alambres",price:0,unit:"rollo",hasVariants:false,totalStock:0,image:rollImages(roll)[0].url,images:rollImages(roll).map(i=>i.url)}));
