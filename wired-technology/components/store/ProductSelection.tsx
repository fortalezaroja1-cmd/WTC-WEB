"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { isInventoryTracked } from "@/lib/utils";

export interface ProductVariant {
  id: string; name: string; sku: string; price: number; stock: number; image: string | null;
}

const SelectionContext = createContext<{
  selected: ProductVariant | null;
  select: (variant: ProductVariant) => void;
} | null>(null);

export function ProductSelectionProvider({ variants, initialVariantId, children }: { variants: ProductVariant[]; initialVariantId?: string; children: ReactNode }) {
  const [selected, setSelected] = useState<ProductVariant | null>(() =>
    variants.find((variant) => variant.id === initialVariantId && (variant.stock > 0 || !isInventoryTracked(variant.sku))) ||
    variants.find((variant) => variant.stock > 0 || !isInventoryTracked(variant.sku)) || variants[0] || null,
  );
  return <SelectionContext.Provider value={{ selected, select: setSelected }}>{children}</SelectionContext.Provider>;
}

export function useProductSelection() {
  const selection = useContext(SelectionContext);
  if (!selection) throw new Error("ProductSelectionProvider no disponible");
  return selection;
}
