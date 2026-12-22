import {NextRequest,NextResponse} from "next/server";
import {revalidatePath} from "next/cache";
import {prisma} from "@/lib/db";
import {getSession} from "@/lib/auth";
import {usesSharedProductInventory as shared} from "@/lib/utils";

const include={brand:true,category:true,variants:{orderBy:{order:"asc"}},images:{orderBy:{order:"asc"}},specs:{orderBy:{order:"asc"}}} as const;
const error=(message:string,status=400)=>NextResponse.json({error:message},{status});
const denied=()=>error("No tienes permiso para esta operación.",403);
export async function GET(req:NextRequest){
 const user=await getSession();
 const q=req.nextUrl.searchParams;
 if(!user || (user.role!=="ADMIN"&&!user.permissions?.includes(q.get("inventory")==="1"?"inventory.view":"products.view")))return denied();
 const products=await prisma.product.findMany({include,orderBy:{updatedAt:"desc"}});
 if(!q.has("editor"))return NextResponse.json(products);
 const [brands,categories]=await Promise.all([
   prisma.brand.findMany({orderBy:{name:"asc"}}),
   prisma.category.findMany({orderBy:{name:"asc"},include:{subcategories:true}})
 ]);
 return NextResponse.json({products,brands,categories,permissions:user.permissions,admin:user.role==="ADMIN"},{headers:{"Cache-Control":"private, no-store"}});
}
class Invalid extends Error{}
const required=(v:unknown)=>{if(typeof v!=="string"||!v.trim())throw new Invalid("Completa los campos obligatorios.");return v.trim()};
function number(v:unknown,stock=false){
 const n=Number(v);
 if(v==null||String(v).trim()===""||!Number.isFinite(n)||n<0||(stock? !Number.isInteger(n)||n>2147483647:n>9999999999.99))throw new Invalid(stock?"Usa cantidades enteras desde cero.":"Revisa los precios.");
 return n;
}
const conflict="El producto cambió mientras editabas. Recarga la página antes de volver a guardar.";
async function save(req:NextRequest){
 const user=await getSession(), inventory=req.method==="PATCH",create=req.method==="POST";
 const stockAccess=user?.role==="ADMIN"||user?.permissions?.includes("inventory.manage");
 if(!user || !(inventory?stockAccess:user.role==="ADMIN"||user.permissions?.includes("products.manage")))return denied();
 if(!req.headers.get("content-type")?.includes("application/json"))return error("Formato incorrecto");
 try{
  const b=await req.json();
  const result=await prisma.$transaction(async tx=>{
   const old=create?null:await tx.product.findUnique({where:{id:required(b.id)},include:{variants:true,images:include.images,specs:include.specs}});
   if(!create&&(!old||old.updatedAt.toISOString()!==b.updatedAt))throw new Invalid(conflict);
   if(!Array.isArray(b.variants)||old?.variants.some(v=>b.variants.filter((x:any)=>x.id===v.id).length!==1))throw new Invalid(conflict);
   const stock=number(b.stock,true),lowStockAlert=number(b.lowStockAlert,true);
   if(!stockAccess&&(stock!==(old?.stock??0)||lowStockAlert!==(old?.lowStockAlert??5)))throw new Invalid("Sin permiso para modificar inventario.");
   const data=inventory?null:{
    name:required(b.name),description:String(b.description??""),unit:required(b.unit),
    featured:b.featured===true,status:b.status,brandId:required(b.brandId),categoryId:required(b.categoryId),
    subcategoryId:b.subcategoryId||null,price:b.price==null||b.price===""?null:number(b.price)
   };
   if(data){
    if(!["DRAFT","PUBLISHED","ARCHIVED"].includes(data.status))throw new Invalid("Estado incorrecto.");
    if(data.subcategoryId&&!await tx.subcategory.findFirst({where:{id:data.subcategoryId,categoryId:data.categoryId}}))throw new Invalid("Revisa la subcategoría.");
    if(data.status==="PUBLISHED"&&b.variants.length&&!b.variants.some((v:any)=>v.active))throw new Invalid("Activa una variante o guarda como borrador.");
   }
   const p=old?await tx.product.update({where:{id:old.id},data:{...data,stock,lowStockAlert,updatedAt:new Date()}}):
    await tx.product.create({data:{...data!,stock,lowStockAlert,sku:required(b.sku),slug:required(b.slug)}});
   async function movement(delta:number,variantId?:string){
    if(!delta)return;
    await tx.stockMovement.create({data:{productId:p.id,variantId,qty:Math.abs(delta),type:delta>0?"MANUAL_IN":"MANUAL_OUT",actor:user!.name,reason:String(b.reason||"Ajuste de catálogo").slice(0,300)}});
   }
   await movement(stock-(old?.stock??0));
   for(const [order,v] of b.variants.entries()){
    const orig=old?.variants.find(x=>x.id===v.id);
    if((v.id&&!orig)||(inventory&&!orig)||(orig&&orig.updatedAt.toISOString()!==v.updatedAt))throw new Invalid(conflict);
    const sku=orig?.sku||required(v.sku);
    const qty=shared(sku)?orig?.stock??0:number(v.stock,true);
    if(!stockAccess&&qty!==(orig?.stock??0))throw new Invalid("Sin permiso para modificar inventario.");
    if(inventory&&qty===orig?.stock)continue;
    const values=inventory?null:{name:orig&&p.sku==="WT-ANDES-7H-12"?orig.name:required(v.name),price:number(v.price),order,active:v.active===true};
    if(values&&values.active&&values.price<=0&&data?.status==="PUBLISHED"&&Number(orig?.price)!==0)throw new Invalid("Indica el precio de cada variante activa.");
    const saved=orig?await tx.variant.update({where:{id:orig.id},data:{...values,stock:qty}}):
     await tx.variant.create({data:{...values!,sku,stock:qty,productId:p.id}});
    await movement(qty-(orig?.stock??0),saved.id);
   }
   if(!inventory){
    if(!Array.isArray(b.specs)||!Array.isArray(b.images))throw new Invalid("Revisa la ficha.");
    if(!old||JSON.stringify(old.specs.map(s=>[s.key,s.value]))!==JSON.stringify(b.specs.map((s:any)=>[s.key,s.value]))){
    await tx.productSpec.deleteMany({where:{productId:p.id}});
    if(b.specs.length)await tx.productSpec.createMany({data:b.specs.map((s:any,order:number)=>({productId:p.id,key:required(s.key),value:required(s.value),order}))});
    }
    if(!old||JSON.stringify(old.images.map(s=>[s.url,s.alt]))!==JSON.stringify(b.images.map((s:any)=>[s.url,s.alt]))){
    await tx.productImage.deleteMany({where:{productId:p.id}});
    if(b.images.length)await tx.productImage.createMany({data:b.images.map((i:any,order:number)=>{
     const url=required(i.url);
     if(!/^(https?:\/\/|\/(?!\/))/.test(url))throw new Invalid("Revisa las imágenes del producto.");
     return {productId:p.id,url,alt:String(i.alt||""),order};
    })});
    }
   }
   return tx.product.findUniqueOrThrow({where:{id:p.id},include});
  },{isolationLevel:"Serializable",timeout:20000});
  revalidatePath("/","layout");
  return NextResponse.json(result);
 }catch(e:any){
  if(e instanceof Invalid)return error(e.message,e.message===conflict?409:400);
  if(e.code==="P2034")return error(conflict,409);
  if(e.code==="P2002")return error("Ya existe ese SKU o enlace de producto.",409);
  console.error("catalog save",e.code);
  return error("No se pudo guardar. Revisa los datos y vuelve a intentarlo.",500);
 }
}
export const PUT=save, POST=save, PATCH=save;
