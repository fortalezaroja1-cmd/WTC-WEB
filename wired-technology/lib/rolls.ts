export const rolls=[
 {sku:"WT-C9H-AL-100",slug:"cable-9-hilos-aleacion-100-m",name:"Cable 9 hilos #12 en aleación · 100 m",amount:160000,mode:"9-hilos",description:"Cable nueve hilos calibre 12. Cable 9hilos. Blanco, negro, verde y rojo. Sin certificación RETIE. Venta pendiente de verificación técnica."},
 {sku:"WT-ALUMINIO-12",slug:"alambre-aluminio-12",name:"Alambre de aluminio #12",amount:0,mode:"aluminio",description:"Alambre aluminio 12. Aluminio calibre 12. Aluminio número 12. Precio y presentación por confirmar."}
];
export type Roll=typeof rolls[number];
export const rollImages=(roll:Roll)=>[0,1,2,3,4].map(i=>({url:"/api/ficha/"+roll.slug+"/"+i,alt:roll.name+" · "+(i===4?"Ficha":roll.amount?["Verde","Blanco","Negro","Rojo"][i]:["Rollo","Conductor","Vista superior","Detalle"][i])}));
export const rollCatalog=rolls.map(roll=>({...roll,id:roll.sku,brand:"Wired",category:"Cables y Alambres",price:0,unit:"rollo",hasVariants:false,totalStock:0,image:rollImages(roll)[0].url,images:rollImages(roll).map(i=>i.url)}));
