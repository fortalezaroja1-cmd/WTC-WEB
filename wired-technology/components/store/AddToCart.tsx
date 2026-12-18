"use client";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ShoppingCart, Plus, Minus, ArrowRight, CreditCard, PackagePlus, RotateCcw, ShieldCheck, Truck } from "lucide-react";
import { useCart } from "./CartProvider";
import { formatCOP, getDiscountPricing, getPublicPrice, hasMarketplaceOffer, isInventoryTracked } from "@/lib/utils";
import { trackMetaEvent } from "@/lib/meta-events";
import { useProductSelection } from "./ProductSelection";
import { productColor } from "@/lib/product-colors";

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
  bundleProducts?: Array<{
    id: string;
    name: string;
    sku: string;
    slug: string;
    price: number;
    stock: number;
    image: string | null;
  }>;
  whatsapp: string;
}

export function AddToCart({ productId, productName, productSku, productSlug, productImage, productUnit, price, stock, variants, bundleProducts = [], whatsapp }: Props) {
  const { addItem, setOpen } = useCart();
  const router = useRouter();
  const hasVariants = variants && variants.length > 0;
  const colorOnlyVariants = Boolean(hasVariants && variants.every((variant) => productColor(variant.name)));
  const { selected: sel, select: selectVariant } = useProductSelection();
  const [qty, setQty] = useState(1);
  const [selectedBundleIds, setSelectedBundleIds] = useState<string[]>([]);

  const curPrice = sel ? sel.price : (price || 0);
  const offer = getDiscountPricing(curPrice);
  const showOffer = hasMarketplaceOffer(productSku);
  const curStock = sel ? sel.stock : (stock || 0);
  const curSku = sel ? sel.sku : productSku;
  const inventoryTracked = isInventoryTracked(curSku);
  const canOrder = !inventoryTracked || curStock > 0;
  const curImage = sel?.image || productImage;
  const displayName = productName + (sel ? ` · ${sel.name}` : "");
  const policyHelpUrl = `https://wa.me/${whatsapp}?text=${encodeURIComponent(`Hola Wired Technology, quiero confirmar las condiciones de envío, garantía o devolución para ${displayName} (${curSku}).`)}`;
  const selectedBundleProducts = bundleProducts.filter((item) => selectedBundleIds.includes(item.id));
  const bundleCurrent = getPublicPrice(curPrice) * qty + selectedBundleProducts.reduce((sum, item) => sum + getPublicPrice(item.price), 0);
  const bundleOriginal = (showOffer ? offer.original : getPublicPrice(curPrice)) * qty + selectedBundleProducts.reduce((sum, item) => {
    const itemCurrent = getPublicPrice(item.price);
    return sum + (hasMarketplaceOffer(item.sku) ? getDiscountPricing(item.price).original : itemCurrent);
  }, 0);
  const bundleSavings = Math.max(0, bundleOriginal - bundleCurrent);

  const handleAdd = (showCart = true) => {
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
    if (showCart) setOpen(true);
  };

  const startOrder = () => {
    if (!canOrder) return;
    handleAdd(false);
    router.push("/checkout");
  };

  const toggleBundleProduct = (id: string) => {
    setSelectedBundleIds((current) => current.includes(id)
      ? current.filter((itemId) => itemId !== id)
      : [...current, id]);
  };

  const addBundle = () => {
    if (!canOrder || selectedBundleProducts.length === 0) return;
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
    selectedBundleProducts.forEach((item) => addItem({
      productId: item.id,
      variantId: null,
      name: item.name,
      sku: item.sku,
      price: item.price,
      qty: 1,
      image: item.image,
      slug: item.slug,
    }));
    trackMetaEvent("AddToCart", {
      content_ids: [curSku, ...selectedBundleProducts.map((item) => item.sku)],
      content_type: "product_group",
      content_name: `Combinación: ${displayName}`,
      value: bundleCurrent,
      currency: "COP",
      num_items: qty + selectedBundleProducts.length,
    });
    setQty(1);
    setOpen(true);
  };

  return (
    <>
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

        {hasVariants && (
          <div className="mb-5">
            <label className="mb-2 block text-sm font-bold text-slate-dark">{colorOnlyVariants ? "Elige el color" : "Elige la presentación"}</label>
            {!colorOnlyVariants && sel?.image && (
              <div className="mb-3 flex items-center gap-3 rounded-xl border border-hair bg-paper/60 p-2.5">
                <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-lg border border-hair bg-white sm:h-28 sm:w-28">
                  <Image src={sel.image} alt={`${productName} · ${sel.name}`} fill unoptimized className="object-contain" sizes="112px" />
                </div>
                <div className="min-w-0">
                  <p className="font-mono text-[10px] font-bold uppercase tracking-[.14em] text-copper">Variante seleccionada</p>
                  <p className="mt-1 text-sm font-bold leading-snug text-ink">{sel.name}</p>
                  <p className="mt-1 text-xs text-muted">La imagen cambia al elegir otra referencia.</p>
                </div>
              </div>
            )}
            {colorOnlyVariants ? (
              <div>
                <p className="mb-3 text-sm text-slate-dark">Color seleccionado: <strong>{sel?.name.replace(/^Color\s+/i, "")}</strong></p>
                <div className="flex flex-wrap gap-2" role="group" aria-label="Colores disponibles">
                  {variants.map((v) => {
                    const color = productColor(v.name);
                    const available = !isInventoryTracked(v.sku) || v.stock > 0;
                    return <button key={v.id} type="button" onClick={() => { selectVariant(v); setQty(1); }} disabled={!available}
                      aria-label={`${v.name}${available ? "" : ", agotado"}`} aria-pressed={sel?.id === v.id}
                      title={`${v.name}${available ? "" : " · Agotado"}`}
                      className={`flex h-12 w-12 items-center justify-center rounded-full border-2 p-1 transition ${sel?.id === v.id ? "border-ink" : "border-transparent hover:border-copper"} ${!available ? "cursor-not-allowed opacity-35" : ""}`}>
                      <span className="h-full w-full rounded-full border border-slate-300" style={{ backgroundColor: color?.value }} />
                    </button>;
                  })}
                </div>
                <p className="mt-2 text-xs text-muted">Selecciona un color para ver su precio. La foto cambia cuando está disponible.</p>
              </div>
            ) : <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {variants.map((v) => {
                const variantTracked = isInventoryTracked(v.sku);
                const variantAvailable = !variantTracked || v.stock > 0;
                const color = productColor(v.name);
                return (
                <button key={v.id} onClick={() => { selectVariant(v); setQty(1); }} disabled={!variantAvailable}
                  className={`min-h-16 rounded-lg border p-2 text-left text-sm font-semibold transition-colors ${
                    sel?.id === v.id ? "border-2 border-[#FF6A00] bg-orange-50" : !variantAvailable ? "cursor-not-allowed border-hair bg-paper text-muted" : "border-hair hover:border-copper"
                  }`}>
                  <div className="flex items-center gap-2">
                    {color && (
                      <span
                        aria-hidden="true"
                        className="h-7 w-7 shrink-0 rounded-full border-2 border-white shadow-[0_0_0_1px_#CBD5E1]"
                        style={{ backgroundColor: color.value }}
                      />
                    )}
                    {v.image && (
                      <span className="relative h-11 w-11 shrink-0 overflow-hidden rounded-md border border-hair bg-white">
                        <Image src={v.image} alt="" fill unoptimized className="object-contain" sizes="44px" />
                      </span>
                    )}
                    <span className="min-w-0">
                      <span className="block leading-tight">{v.name}</span>
                      <span className="mt-1 block font-mono text-[10px] font-normal">{variantAvailable ? formatCOP(getPublicPrice(v.price)) : "Agotado"}</span>
                    </span>
                  </div>
                </button>
                );
              })}
            </div>}
          </div>
        )}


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

        <label className="mb-2 block text-sm font-bold text-slate-dark">Cantidad</label>
        <div className="mb-3 flex items-center gap-3">
          <div className="flex items-center rounded-lg border border-hair bg-white">
            <button onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="Quitar una unidad" className="flex h-12 w-11 items-center justify-center"><Minus size={18} /></button>
            <span className="min-w-[42px] text-center font-mono text-lg font-semibold">{qty}</span>
            <button onClick={() => setQty((q) => Math.min(inventoryTracked ? (curStock || 1) : 999, q + 1))} aria-label="Agregar una unidad" className="flex h-12 w-11 items-center justify-center"><Plus size={18} /></button>
          </div>
          <button onClick={() => handleAdd()} disabled={!canOrder}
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

        <div className="mb-5 rounded-xl border border-green/20 bg-green-50/60 p-3.5">
          <p className="text-sm font-black text-slate-dark">Protecciones de tu compra</p>
          <div className="mt-3 grid grid-cols-3 gap-2" aria-label="Sellos de confianza">
            {[
              { icon: CreditCard, title: "Pago seguro", text: "PSE o transferencia" },
              { icon: Truck, title: "Envío claro", text: "Valor antes de pagar" },
              { icon: ShieldCheck, title: "Garantía y devolución", text: "Pedido + evidencia" },
            ].map(({ icon: Icon, title, text }) => (
              <div key={title} className="rounded-lg border border-green/15 bg-white px-2 py-3 text-center shadow-sm">
                <Icon size={20} className="mx-auto text-green" aria-hidden="true" />
                <p className="mt-2 text-[11px] font-black leading-tight text-slate-dark">{title}</p>
                <p className="mt-1 text-[10px] leading-tight text-muted">{text}</p>
              </div>
            ))}
          </div>
          <div className="mt-3 grid gap-2 text-xs leading-relaxed text-slate-dark">
            <p><strong>Envío sin sorpresas:</strong> cotizamos destino, peso y dimensiones y lo incluimos en el total antes de pagar. Recoger en tienda no genera flete.</p>
            <p className="flex items-start gap-2"><RotateCcw size={15} className="mt-0.5 shrink-0 text-green" aria-hidden="true" /><span><strong>Garantías y devoluciones:</strong> el caso queda ligado al pedido; revisamos la evidencia y confirmamos por escrito el proceso aplicable.</span></p>
          </div>
          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 border-t border-green/15 pt-3 text-xs font-bold">
            <Link href="/politicas-comerciales" className="text-green underline decoration-green/40 underline-offset-2 hover:text-copper">Ver condiciones completas</Link>
            <a href={policyHelpUrl} target="_blank" rel="noreferrer" className="text-green underline decoration-green/40 underline-offset-2 hover:text-copper">Consultar esta referencia</a>
          </div>
        </div>

      </div>
    </div>
    {bundleProducts.length > 0 && (
      <section className="mt-4 overflow-hidden rounded-2xl border border-copper/30 bg-[#FFF9F3] shadow-sm" aria-labelledby="bundle-title">
        <div className="border-b border-copper/15 bg-white px-4 py-4 sm:px-5">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-copper text-white"><PackagePlus size={21} aria-hidden="true" /></span>
            <div>
              <p className="font-mono text-[10px] font-bold uppercase tracking-[.14em] text-copper">También te puede servir</p>
              <h2 id="bundle-title" className="mt-1 font-display text-xl font-extrabold text-ink">Completa tu pedido en un clic</h2>
              <p className="mt-1 text-xs leading-relaxed text-muted">Lleva la referencia elegida y marca solo los complementos que necesitas.</p>
            </div>
          </div>
        </div>

        <div className="space-y-2 p-4 sm:p-5">
          <div className="flex items-center gap-3 rounded-xl border-2 border-copper bg-white p-3">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-copper text-sm font-black text-white" aria-hidden="true">✓</span>
            <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg border border-hair bg-white">
              {curImage ? <Image src={curImage} alt="" fill unoptimized className="object-contain" sizes="56px" /> : <ShoppingCart size={19} className="absolute inset-0 m-auto text-copper" />}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold leading-snug text-ink">{displayName}</p>
              <p className="mt-1 text-xs font-bold text-copper">{qty > 1 ? `${qty} × ` : ""}{formatCOP(getPublicPrice(curPrice))}</p>
            </div>
          </div>

          {bundleProducts.map((item) => {
            const checked = selectedBundleIds.includes(item.id);
            const pricing = getDiscountPricing(item.price);
            const itemOffer = hasMarketplaceOffer(item.sku);
            return (
              <label key={item.id} className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 transition-colors ${checked ? "border-copper bg-white" : "border-hair bg-white/60"}`}>
                <input type="checkbox" checked={checked} onChange={() => toggleBundleProduct(item.id)} className="h-5 w-5 shrink-0 accent-[#B56A2D]" />
                <span className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg border border-hair bg-white">
                  {item.image ? <Image src={item.image} alt="" fill unoptimized className="object-contain" sizes="56px" /> : <PackagePlus size={19} className="absolute inset-0 m-auto text-copper" />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-bold leading-snug text-ink">{item.name}</span>
                  <span className="mt-1 flex flex-wrap items-center gap-1.5 text-xs">
                    {itemOffer && <span className="text-muted line-through">{formatCOP(pricing.original)}</span>}
                    <strong className="text-copper">{formatCOP(pricing.current)}</strong>
                  </span>
                </span>
              </label>
            );
          })}

          <div className="mt-3 rounded-xl bg-white p-4">
            {bundleSavings > 0 && <div className="mb-1 flex items-center justify-between gap-3 text-sm text-green"><span>Ahorro web del paquete</span><strong>-{formatCOP(bundleSavings)}</strong></div>}
            <div className="flex items-end justify-between gap-3"><span className="text-sm font-bold text-slate-dark">Total de la combinación</span><strong className="font-display text-2xl text-[#F05A00]">{formatCOP(bundleCurrent)}</strong></div>
            <p className="mt-1 text-[11px] leading-relaxed text-muted">IVA incluido. El ahorro corresponde a las ofertas web vigentes; no se añade un descuento ficticio por agrupar.</p>
          </div>

          <button type="button" onClick={addBundle} disabled={!canOrder || selectedBundleProducts.length === 0}
            className="flex min-h-14 w-full items-center justify-center gap-2 rounded-xl bg-green px-4 text-sm font-black uppercase text-white shadow-sm transition-colors hover:bg-green/90 disabled:cursor-not-allowed disabled:opacity-40">
            <PackagePlus size={19} aria-hidden="true" /> Agregar combinación al pedido
          </button>
          <p className="text-center text-[11px] leading-relaxed text-muted">Antes de pagar confirmamos inventario, compatibilidad solicitada y costo de envío.</p>
        </div>
      </section>
    )}
    <button type="button" onClick={() => handleAdd()} disabled={!canOrder}
      className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] left-4 right-[6.75rem] z-[80] flex min-h-14 items-center justify-center gap-2 rounded-xl bg-[#FF6A00] px-3 text-left text-white shadow-2xl transition-colors hover:bg-[#E85F00] disabled:cursor-not-allowed disabled:opacity-50 md:hidden"
      aria-label={!canOrder ? "Producto agotado" : `Agregar ${displayName} al pedido`}>
      <ShoppingCart size={20} className="shrink-0" aria-hidden="true" />
      <span className="min-w-0">
        <span className="block truncate text-sm font-black uppercase">{!canOrder ? "Agotado" : "Agregar al pedido"}</span>
        <span className="block truncate text-[11px] font-semibold text-white/90">{formatCOP(offer.current)}{sel ? ` · ${sel.name}` : ""}</span>
      </span>
    </button>
    </>
  );
}

