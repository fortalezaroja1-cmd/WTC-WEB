import {rollCatalog} from "@/lib/rolls";
import {ProductCatalog} from "@/components/store/ProductCatalog";
import { prisma } from "@/lib/db";
import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { getCatalogStock } from "@/lib/utils";

export default async function CategoriaPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;

  const category = await prisma.category.findUnique({
    where: { slug },
    include: { subcategories: { where: { active: true }, orderBy: { order: "asc" } } },
  });
  // Compatibilidad con enlaces antiguos: la categoría pudo cambiar de slug.
  if (!category && slug === "cables") redirect("/productos?q=cable");
  if (!category) notFound();

  const products = await prisma.product.findMany({
    where: { categoryId: category.id, status: "PUBLISHED" },
    include: { brand: true, variants: {where:{active:true}}, images: { orderBy: { order: "asc" } } },
    orderBy: [{ featured: "desc" }, { name: "asc" }],
  });

  const cards=products.map(p=>({
    id:p.id,name:p.name,category:category.name,slug:p.slug,brand:p.brand.name,sku:p.sku,
    price:p.variants.length?Math.min(...p.variants.map(v=>Number(v.price))):Number(p.price)||0,
    description:p.description||"",unit:p.unit,hasVariants:!!p.variants.length,totalStock:getCatalogStock(p.stock,p.variants),
    image:p.images[0]?.url||null,images:[...p.images.map(i=>i.url),...p.variants.flatMap(v=>v.image?[v.image]:[])]
  }));
  const extras=slug==="cables-y-alambres"?rollCatalog.filter(r=>!cards.some(p=>p.slug===r.slug)):[];
  return <>
    <div className="mx-auto max-w-[1380px] px-5 py-3">
      <Link href="/" className="inline-flex items-center gap-1 text-sm font-semibold text-copper"><ArrowLeft size={14}/>Inicio</Link>
    </div>
    <ProductCatalog title={category.name} products={[...extras,...cards]} />
  </>;
}