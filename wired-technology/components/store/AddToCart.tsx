"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ShoppingCart, Plus, Minus, ArrowRight, BadgeCheck, CreditCard, Truck } from "lucide-react";
import { useCart } from "./CartProvider";
import { formatCOP, getDiscountPricing, getPublicPrice, hasMarketplaceOffer, isInventoryTracked } from "@/lib/utils";
import { trackMetaEvent } from "@/lib/meta-events";

interface Variant {
  id: string; name: string; sku: string; price: number; stock: number; image: string | null;
}

interface Props {
  productId: string;
  productName: string;
  productSku: string;
  productSlug: string;
  productUnit: string;
  productImage: string | null;
  price?: number;
  stock?: number;
  variants?: Variant[];
  whatsapp: string;
}

export function AddToCart({ productId, productName, productSku, productSlug, productImage, productUnit, price, stock, variants, whatsapp }: Props) {
  const { addItem } = useCart();
  const router = useRouter();
  const hasVariants = variants && variants.length > 0;
  const [selId, setSelId] = useState(hasVariants ? (variants.find(v => v.stock > 0 || !isInventoryTracked(v.sku))?.id || variants[0].id) : null);
  const [qty, setQty] = useState(1);

  const sel = hasVariants ? variants.find((v) => v.id === selId) : null;
  const curPrice = sel ? sel.price : (price || 0);
  const offer = getDiscountPricing(curPrice);
  const showOffer = hasMarketplaceOffer(productSku);
  const curStock = sel ? sel.stock : (stock || 0);
  const curSku = sel ? sel.sku : productSku;
  const inventoryTracked = isInventoryTracked(curSku);
  const canOrder = !inventoryTracked || curStock > 0;
  const curImage = sel?.image || productImage;
  const displayName = productName + (sel ? ` · ${sel.name}` : "");

  const handleAdd = () => {
    if (!canOrder) return;
    addItem({
      productId,
      variantId: sel?.id || null,
      name: displayName,
      sku: curSku,
      price: curPrice,
      qty,
      image: curImage,
      slug: productSlug,
    });
    trackMetaEvent("AddToCart", {
      content_ids: [curSku],
      content_type: "product",
      content_name: displayName,
      value: getPublicPrice(curPrice) * qty,
      currency: "COP",
      num_items: qty,
    });
    setQty(1);
  };

  const startOrder = () => {
    if (!canOrder) return;
    handleAdd();
    router.push("/checkout");
  };

  return (
    <div className="overflow-hidden rounded-2xl border-2 border-[#FF6A00] bg-white shadow-sm">
      {showOffer && <div className="flex items-center justify-between gap-3 bg-[#FF6A00] px-4 py-2.5 text-white">
        <span className="text-xs font-black uppercase italic tracking-wide">Oferta web</span>
        <span className="text-xs font-bold">-{offer.discountPercent}% · IVA incluido</span>
      </div>}

      <div className="p-4 sm:p-5">
        <div className="mb-4 border-b border-hair pb-4">
          {showOffer && <div className="mb-1 flex flex-wrap items-center gap-2">
            <span className="text-sm text-muted line-through decoration-alert/70">{formatCOP(offer.original)}</span>
            <span className="rounded-sm border border-[#FF6A00] px-2 py-0.5 text-[11px] font-bold uppercase text-[#F05A00]">Ahorras {formatCOP(offer.savings)}</span>
          </div>}
          <div className="flex flex-wrap items-end gap-x-2.5 gap-y-1">
            <span className="font-display text-[34px] font-extrabold leading-none tracking-tight text-[#F05A00] sm:text-[40px]">{formatCOP(offer.current)}</span>
            <span className="pb-1 text-sm font-medium text-muted">por {productUnit}</span>
          </div>
          <p className="mt-2 text-xs font-semibold text-slate-dark">Precio final del producto con IVA incluido</p>
        </div>

        <div className="mb-5">
          {!inventoryTracked ? (
            <span className="inline-flex rounded-sm bg-green-50 px-2.5 py-1 text-sm font-bold uppercase text-green">Disponible bajo confirmación</span>
          ) : curStock <= 0 ? (
            <span className="inline-flex rounded-sm bg-red-50 px-2.5 py-1 text-sm font-bold uppercase text-alert">Agotado</span>
          ) : curStock <= 10 ? (
            <span className="inline-flex rounded-sm bg-orange-50 px-2.5 py-1 text-sm font-bold uppercase text-[#F05A00]">Solo hay {curStock} disponibles</span>
          ) : (
            <span className="inline-flex rounded-sm bg-green-50 px-2.5 py-1 text-sm font-bold uppercase text-green">Disponible</span>
          )}
        </div>

        {hasVariants && (
          <div className="mb-5">
            <label className="mb-2 block text-sm font-bold text-slate-dark">Elige la presentación</label>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {variants.map((v) => {
                const variantTracked = isInventoryTracked(v.sku);
                const variantAvailable = !variantTracked || v.stock > 0;
                return (
                <button key={v.id} onClick={() => { setSelId(v.id); setQty(1); }} disabled={!variantAvailable}
                  className={`min-h-16 rounded-lg border px-3 py-2 text-left text-sm font-semibold transition-colors ${
                    selId === v.id ? "border-2 border-[#FF6A00] bg-orange-50" : !variantAvailable ? "cursor-not-allowed border-hair bg-paper text-muted" : "border-hair hover:border-copper"
                  }`}>
                  <div>{v.name}</div>
                  <div className="mt-1 font-mono text-[10px] font-normal">{variantAvailable ? formatCOP(getPublicPrice(v.price)) : "Agotado"}</div>
                </button>
                );
              })}
            </div>
          </div>
        )}

        <label className="mb-2 block text-sm font-bold text-slate-dark">Cantidad</label>
        <div className="mb-3 flex items-center gap-3">
          <div className="flex items-center rounded-lg border border-hair bg-white">
            <button onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="Quitar una unidad" className="flex h-12 w-11 items-center justify-center"><Minus size={18} /></button>
            <span className="min-w-[42px] text-center font-mono text-lg font-semibold">{qty}</span>
            <button onClick={() => setQty((q) => Math.min(inventoryTracked ? (curStock || 1) : 999, q + 1))} aria-label="Agregar una unidad" className="flex h-12 w-11 items-center justify-center"><Plus size={18} /></button>
          </div>
          <button onClick={handleAdd} disabled={!canOrder}
            className={`flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl px-3 text-sm font-bold transition-colors ${
              !canOrder ? "cursor-not-allowed bg-paper text-muted" : "border-2 border-ink bg-white text-ink hover:border-copper hover:text-copper"
            }`}>
            <ShoppingCart size={17} /> {!canOrder ? "Agotado" : "Agregar al pedido"}
          </button>
        </div>

        <button type="button" onClick={startOrder} disabled={!canOrder}
          className="flex min-h-14 w-full items-center justify-center gap-2 rounded-xl bg-[#FF6A00] px-4 text-base font-black uppercase text-white shadow-sm transition-colors hover:bg-[#E85F00] disabled:opacity-40">
          Comprar este producto <ArrowRight size={19} aria-hidden="true" />
        </button>
        <p className="mt-3 text-center text-xs leading-relaxed text-muted">
          Primero revisas el pedido. Confirmamos inventario y entrega antes de generar el pago.
        </p>

        <div className="mt-4 grid gap-2 border-t border-hair pt-4 text-sm">
          <div className="flex items-center gap-2"><Truck size={17} className="shrink-0 text-green" /><span>Envío calculado por destino y peso antes de pagar</span></div>
          <div className="flex items-center gap-2"><CreditCard size={17} className="shrink-0 text-green" /><span>Pago por PSE o transferencia bancaria</span></div>
          <div className="flex items-center gap-2"><BadgeCheck size={17} className="shrink-0 text-green" /><span>Referencia e inventario confirmados antes del pago</span></div>
        </div>
      </div>
    </div>
  );
}

