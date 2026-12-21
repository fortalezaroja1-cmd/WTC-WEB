import {rollCatalog} from "@/lib/rolls";
import { prisma } from "@/lib/db";
import { ProductCatalog } from "@/components/store/ProductCatalog";
import { getCatalogStock } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function ProductosPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const params = await searchParams;
  const q = params.q || "";

  const products = await prisma.product.findMany({
    where: { status: "PUBLISHED" },
    include: {
      brand: true,
      category: true,
      variants: {where:{active:true}},
      images: { orderBy: { order: "asc" } },
    },
    orderBy: [{ featured: "desc" }, { name: "asc" }],
  });

  const catalogProducts = products.map((product) => {
    const hasVariants = product.variants.length > 0;
    const minPrice = hasVariants
      ? Math.min(...product.variants.map((variant) => Number(variant.price)))
      : Number(product.price) || 0;
    const totalStock = getCatalogStock(product.stock, product.variants);

    return {
      id: product.id,
      slug: product.slug,
      name: product.name,
      sku: product.sku,
      brand: product.brand.name,
      category: product.category.name,
      description: product.description || "",
      images: [...product.images.map(i=>i.url),...product.variants.flatMap(v=>v.image?[v.image]:[])],
      image: product.images[0]?.url || null,
      price: minPrice,
      hasVariants,
      unit: product.unit,
      totalStock,
    };
  });

  return <ProductCatalog products={[...rollCatalog.filter(r=>!catalogProducts.some(p=>p.slug===r.slug)),...catalogProducts]} initialQuery={q} />;
}
