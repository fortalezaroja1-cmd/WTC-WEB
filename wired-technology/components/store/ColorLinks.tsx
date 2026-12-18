import Link from "next/link";
import { productColor } from "@/lib/product-colors";
import { isInventoryTracked } from "@/lib/utils";

export type ColorOption = { id: string; name: string; sku: string; stock: number };

export function ColorLinks({ slug, variants }: { slug: string; variants?: ColorOption[] }) {
  if (!variants?.length || !variants.every((variant) => productColor(variant.name))) return null;
  return <div className="mt-3 flex flex-wrap gap-1" aria-label="Elige un color">
    {variants.map((variant) => {
      const color = productColor(variant.name)!;
      const available = !isInventoryTracked(variant.sku) || variant.stock > 0;
      return available ? <Link key={variant.id} href={`/productos/${slug}?variante=${encodeURIComponent(variant.id)}`}
        aria-label={`Ver ${variant.name}`} title={variant.name} className="flex h-10 w-10 items-center justify-center rounded-full border border-transparent hover:border-ink focus-visible:border-ink">
        <span className="h-7 w-7 rounded-full border border-slate-400" style={{ backgroundColor: color.value }} />
      </Link> : <span key={variant.id} title={`${variant.name} · Agotado`} aria-label={`${variant.name}, agotado`} className="flex h-10 w-10 items-center justify-center opacity-30"><span className="h-7 w-7 rounded-full border border-slate-400" style={{ backgroundColor: color.value }} /></span>;
    })}
  </div>;
}
