"use client";

import {OrderProgress} from "./OrderProgress";
import {activeRewards,rewardFor} from "@/lib/rewards";
import {KitLines} from "./KitLines";
import { galleryUrl } from "@/lib/gallery-url";
import Image from "next/image";
import Link from "next/link";
import {freight,shippingTowns,freeKit,includedRoll} from "@/lib/shipping-zones";
import { useState,useEffect } from "react";
import { useRouter } from "next/navigation";
import { ShoppingCart, Plus, Minus, ArrowRight, CreditCard, PackagePlus, RotateCcw, ShieldCheck, Truck } from "lucide-react";
import { useCart } from "./CartProvider";
import { MIN_PRODUCTS, minimumMessage, formatCOP, getDiscountPricing, getPublicPrice, hasMarketplaceOffer, isInventoryTracked, isImported, quoteOnly, rangePrice } from "@/lib/utils";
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

const COLOR_SWATCHES: Record<string, string> = {
  blanco: "#ffffff",
  rojo: "#dc2626",
  negro: "#111827",
  verde: "#16a34a",
  azul: "#2563eb",
  amarillo: "#facc15",
};

function variantColor(name: string) {
  const normalized = name.toLowerCase();
  return Object.entries(COLOR_SWATCHES).find(([color]) => normalized.includes(color));
}

export function AddToCart({ productId, productName, productSku, productSlug, productImage, productUnit, price, stock, variants, bundleProducts = [], whatsapp }: Props) {
  const { addItem, setOpen } = useCart();
  const router = useRouter();
  const hasVariants = variants && variants.length > 0;
  const colorOnlyVariants = Boolean(hasVariants && variants.every((variant) => variantColor(variant.name)));
  const [selId, setSelId] = useState(hasVariants ? (variants.find(v => v.stock > 0 || !isInventoryTracked(v.sku))?.id || variants[0].id) : null);
  const kitCart=useCart();
  const [qty, setQty] = useState(1);
  const [selectedBundleIds, setSelectedBundleIds] = useState(() => bundleProducts.map((item) => item.id));

  const sel = hasVariants ? variants.find((v) => v.id === selId) : null;
  const curPrice = sel ? sel.price : (price || 0);
  const offer = getDiscountPricing(curPrice,productSku);
  const showOffer = hasMarketplaceOffer(productSku);
  const curStock = sel ? sel.stock : (stock || 0);
  const curSku = sel ? sel.sku : productSku;
  const inventoryTracked = isInventoryTracked(curSku);
  const canOrder = !inventoryTracked || curStock > 0;
  const curImage = sel?.image || productImage;
  const versions = ["WT-AL-10","WT-AL-12","WT-AL-14","WT-C7H-12"].includes(productSku);
  const [plus,setPlus]=useState(false);
  const displayName = productName + (versions?" · Económico":"") + (sel ? ` · ${sel.name}` : "");
  const [town,setTown]=useState("");
  useEffect(()=>{try{setTown(sessionStorage.getItem("wt_freight_city")||"")}catch{}},[]);
  const projected=[...kitCart.items.map(p=>({...p,price:getPublicPrice(p.price,p.sku)})),
    {name:displayName,price:offer.current,qty,unit:productUnit,sku:curSku}];
  const amount=projected.reduce((sum,p)=>sum+p.price*p.qty,0);
  const live=kitCart.hydrated&&activeRewards();
  const promo=rewardFor(amount,projected,live?kitCart.benefit.id:"");
  const net=promo.rate===kitCart.benefit.rate?promo.net:amount;
  const included=projected.some(p=>freeKit(p.sku))||projected.every(p=>includedRoll(p.sku));
  const cost=freight({city:town,pickup:false,office:false},projected.map(p=>({...p,total:p.price*p.qty})),net);
  const policyHelpUrl = `https://wa.me/${whatsapp}?text=${encodeURIComponent(`Hola Wired Technology, quiero confirmar las condiciones de envío, garantía o devolución para ${displayName} (${curSku}).`)}`;
  const selectedBundleProducts = bundleProducts.filter((item) => selectedBundleIds.includes(item.id));
  const bundleCurrent = offer.current * qty + selectedBundleProducts.reduce((sum, item) => sum + getPublicPrice(item.price,item.sku), 0);
  const bundleOriginal = (showOffer ? offer.original : offer.current) * qty + selectedBundleProducts.reduce((sum, item) => {
    const itemCurrent = getPublicPrice(item.price,item.sku);
    return sum + (hasMarketplaceOffer(item.sku) ? getDiscountPricing(item.price,item.sku).original : itemCurrent);
  }, 0);
  const bundleSavings = Math.max(0, bundleOriginal - bundleCurrent);

  const handleAdd = () => {
    if (!canOrder) return;
    addItem({
      productId,
      variantId: sel?.id || null,
      name: displayName,
      unit: productUnit,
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
      value: offer.current * qty,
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
      unit: productUnit,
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

  const selector=versions?<section className="mb-4 rounded-2xl border border-hair bg-paper p-4">
    <h2 className="mb-3 text-sm font-extrabold">Elige tu versión</h2>
    <div className="flex items-center justify-center gap-3">
      <button type="button" onClick={()=>setPlus(false)} className={plus?"text-sm":"text-sm font-extrabold text-copper"}>Económico</button>
      <button type="button" role="switch" aria-label="Centelsa Plus" aria-checked={plus} onClick={()=>setPlus(!plus)} className={"relative h-8 w-14 shrink-0 rounded-full transition-colors "+(plus?"bg-copper":"bg-graphite")}><span className={"absolute top-1 size-6 rounded-full bg-white shadow transition-transform "+(plus?"left-1 translate-x-6":"left-1")}/></button>
      <button type="button" onClick={()=>setPlus(true)} className={plus?"text-sm font-extrabold text-copper":"text-sm"}>Centelsa Plus</button>
    </div>
    <p aria-live="polite" className="mt-3 text-center text-xs text-slate-dark">{plus?"Precio y certificado de la referencia por confirmar.":"Económico · Precio publicado para esta versión."}</p>
  </section>:null;
  if(versions&&plus)return <>{selector}<div className="rounded-2xl border border-hair bg-white p-5">
    <h3 className="text-xl font-extrabold">Centelsa Plus · {productName}</h3>
    <p className="my-3 text-sm">Solicita la cotización y el certificado del producto original antes de comprar.</p>
    <a className="block rounded-full bg-copper px-4 py-3 text-center font-bold text-white" href={"https://wa.me/"+whatsapp+"?text="+encodeURIComponent("Hola Wired, solicito precio, disponibilidad y certificado de Centelsa Plus original para "+productName+".")}>Solicitar precio y certificado</a>
  </div></>;
  return (
    <>
    {selector}
    <div className="overflow-hidden rounded-2xl border-2 border-[#06141e] bg-white shadow-sm">
      {showOffer && <div className="flex items-center justify-between gap-3 bg-[#06141e] px-4 py-2.5 text-white">
        <span className="text-xs font-black uppercase italic tracking-wide">Oferta web</span>
        <span className="text-xs font-bold">-{offer.discountPercent}%</span>
      </div>}

      <div className="p-4 sm:p-5">
        <div className="mb-4 border-b border-hair pb-4">
          {isImported(productSku) && !showOffer && <p className="mb-2 text-sm font-bold text-green">Te ahorras $0</p>}
          {showOffer && <div className="mb-1 flex flex-wrap items-center gap-2">
            <span className="text-sm text-muted line-through decoration-alert/70">{formatCOP(offer.original)}</span>
            <span className="rounded-sm border border-[#06141e] px-2 py-0.5 text-[11px] font-bold uppercase text-[#006584]">Te ahorras {formatCOP(offer.savings)}</span>
          </div>}
          <div className="flex flex-wrap items-end gap-x-2.5 gap-y-1">
            <span className="font-display text-[34px] font-extrabold leading-none tracking-tight text-[#006584] sm:text-[40px]">{formatCOP(offer.current)}</span>
            <span className="pb-1 text-sm font-medium text-muted">por {productUnit}</span>
          </div>
          <div className="mt-3 rounded-xl bg-cyan-50 p-3 text-sm text-graphite">
          <p className="mb-2 font-bold">{kitCart.items.length?"Tu carrito si agregas ":"Tu pedido con "}{qty} {qty===1?"unidad":"unidades"} · {formatCOP(net)}</p>
          <OrderProgress amount={amount} net={net} included={included} showGifts={live}/>
          {kitCart.benefit.discount>0&&promo.rate!==kitCart.benefit.rate&&<p className="mt-2">Cambia tu nivel. Para usar el nuevo bono debes volver a jugar.</p>}
          <div className="mt-3">
          {!cost.quoted||cost.amount>0?<>
          <label className="flex items-center gap-2 font-bold" htmlFor="product-city"><Truck size={16}/>Calcula tu envío urbano</label>
          <input id="product-city" autoComplete="shipping address-level2" value={town} list="product-towns" placeholder="Municipio de entrega" className="my-2 w-full rounded-lg border bg-white p-2" onChange={e=>{setTown(e.target.value);try{sessionStorage.setItem("wt_freight_city",e.target.value)}catch{}}}/>
          <datalist id="product-towns">{shippingTowns.map(t=><option key={t} value={t}/>)}</datalist>
          </>:null}
          <p aria-live="polite">{cost.label}{cost.quoted&&cost.amount>0?" · Envío "+formatCOP(cost.amount):""}</p>
          {cost.quoted&&<p className="mt-1 font-bold">Total con envío {formatCOP(net+cost.amount)}</p>}
          </div></div>
          {offer.current<MIN_PRODUCTS && <p className="mt-2 rounded-lg bg-cyan-50 p-3 text-sm">{minimumMessage}</p>}
          <button type="button" onClick={handleAdd} disabled={!canOrder}
            className="mt-4 hidden min-h-14 w-full items-center justify-center gap-2 rounded-xl bg-[#06141e] px-4 text-base font-black uppercase text-white shadow-sm transition-colors hover:bg-[#005f79] disabled:cursor-not-allowed disabled:opacity-40 md:flex">
            <ShoppingCart size={19} aria-hidden="true" /> {!canOrder ? "Agotado" : "Agregar al carrito"}
          </button>
        </div>

        <div className="mb-5 rounded-xl border border-green/20 bg-green-50/60 p-3.5">
          <p className="text-sm font-black text-slate-dark">Protecciones de tu compra</p>
          <div className="mt-3 grid grid-cols-3 gap-2" aria-label="Sellos de confianza">
            {[
              { icon: CreditCard, title: "Pago seguro", text: "Contraentrega, transferencia o pago en línea" },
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
            <p><strong>Envío sin sorpresas:</strong> calculamos el flete por municipio antes de pagar. Las zonas rurales requieren cotización. Recoger en tienda no genera flete.</p>
            <p className="flex items-start gap-2"><RotateCcw size={15} className="mt-0.5 shrink-0 text-green" aria-hidden="true" /><span><strong>Garantías y devoluciones:</strong> el caso queda ligado al pedido; revisamos la evidencia y confirmamos por escrito el proceso aplicable.</span></p>
          </div>
          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 border-t border-green/15 pt-3 text-xs font-bold">
            <Link href="/politicas-comerciales" className="text-green underline decoration-green/40 underline-offset-2 hover:text-copper">Ver condiciones completas</Link>
            <a href={policyHelpUrl} target="_blank" rel="noreferrer" className="text-green underline decoration-green/40 underline-offset-2 hover:text-copper">Consultar esta referencia</a>
          </div>
        </div>

        <div className="mb-5">
          {!inventoryTracked ? (
            <span className="inline-flex rounded-sm bg-green-50 px-2.5 py-1 text-sm font-bold uppercase text-green">Disponible</span>
          ) : curStock <= 0 ? (
            <span className="inline-flex rounded-sm bg-red-50 px-2.5 py-1 text-sm font-bold uppercase text-alert">Agotado</span>
          ) : curStock <= 10 ? (
            <span className="inline-flex rounded-sm bg-cyan-50 px-2.5 py-1 text-sm font-bold uppercase text-[#006584]">Solo hay {curStock} disponibles</span>
          ) : (
            <span className="inline-flex rounded-sm bg-green-50 px-2.5 py-1 text-sm font-bold uppercase text-green">Disponible</span>
          )}
        </div>

        {hasVariants && (
          <div className="mb-5">
            <label className="mb-2 block text-sm font-bold text-slate-dark">{colorOnlyVariants ? "Elige el color" : "Elige la presentación"}</label>
            {sel?.image && (
              <div className="mb-3 flex items-center gap-3 rounded-xl border border-hair bg-paper/60 p-2.5">
                <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-lg border border-hair bg-white sm:h-28 sm:w-28">
                  <Image src={galleryUrl(sel.image)} alt={`${productName} · ${sel.name}`} fill className="object-contain" sizes="112px" />
                </div>
                <div className="min-w-0">
                  <p className="font-mono text-[10px] font-bold uppercase tracking-[.14em] text-copper">Variante seleccionada</p>
                  <p className="mt-1 text-sm font-bold leading-snug text-ink">{sel.name}</p>
                  <p className="mt-1 text-xs text-muted">La imagen cambia al elegir otra referencia.</p>
                </div>
              </div>
            )}
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {variants.map((v) => {
                const variantTracked = isInventoryTracked(v.sku);
                const variantAvailable = !variantTracked || v.stock > 0;
                const color = variantColor(v.name);
                return (
                <button key={v.id} onClick={() => { setSelId(v.id); setQty(1); }} disabled={!variantAvailable}
                  className={`min-h-16 rounded-lg border p-2 text-left text-sm font-semibold transition-colors ${
                    selId === v.id ? "border-2 border-[#06141e] bg-cyan-50" : !variantAvailable ? "cursor-not-allowed border-hair bg-paper text-muted" : "border-hair hover:border-copper"
                  }`}>
                  <div className="flex items-center gap-2">
                    {color && (
                      <span
                        aria-hidden="true"
                        className="h-7 w-7 shrink-0 rounded-full border-2 border-white shadow-[0_0_0_1px_#CBD5E1]"
                        style={{ backgroundColor: color[1] }}
                      />
                    )}
                    {v.image && (
                      <span className="relative h-11 w-11 shrink-0 overflow-hidden rounded-md border border-hair bg-white">
                        <Image src={galleryUrl(v.image)} alt="" fill className="object-contain" sizes="44px" />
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
            <ShoppingCart size={17} /> {!canOrder ? "Agotado" : "Agregar al carrito"}
          </button>
        </div>

        <button type="button" onClick={startOrder} disabled={!canOrder}
          className="flex min-h-14 w-full items-center justify-center gap-2 rounded-xl bg-[#06141e] px-4 text-base font-black uppercase text-white shadow-sm transition-colors hover:bg-[#005f79] disabled:opacity-40">
          Comprar este producto <ArrowRight size={19} aria-hidden="true" />
        </button>
        <p className="mt-3 text-center text-xs leading-relaxed text-muted">
          Elige la entrega y revisa el total antes de pagar.
        </p>

      </div>
    </div>
    <KitLines sku={productSku} qty={qty} products={kitCart.recommendations}/>
    {bundleProducts.length > 0 && (
      <section className="mt-4 overflow-hidden rounded-2xl border border-copper/30 bg-[#ecfaff] shadow-sm" aria-labelledby="bundle-title">
        <div className="border-b border-copper/15 bg-white px-4 py-4 sm:px-5">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-copper text-white"><PackagePlus size={21} aria-hidden="true" /></span>
            <div>
              <p className="font-mono text-[10px] font-bold uppercase tracking-[.14em] text-copper">Una compra llama a la otra</p>
              <h2 id="bundle-title" className="mt-1 font-display text-xl font-extrabold text-ink">Completa tu pedido en un clic</h2>
              <p className="mt-1 text-xs leading-relaxed text-muted">Lleva la referencia elegida y marca solo los complementos que necesitas.</p>
            </div>
          </div>
        </div>

        <div className="space-y-2 p-4 sm:p-5">
          <div className="flex items-center gap-3 rounded-xl border-2 border-copper bg-white p-3">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-copper text-sm font-black text-white" aria-hidden="true">✓</span>
            <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg border border-hair bg-white">
              {curImage ? <Image src={galleryUrl(curImage)} alt="" fill className="object-contain" sizes="56px" /> : <ShoppingCart size={19} className="absolute inset-0 m-auto text-copper" />}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold leading-snug text-ink">{displayName}</p>

              <p className="mt-1 text-xs font-bold text-copper">{qty > 1 ? `${qty} × ` : ""}{formatCOP(offer.current)}</p>
            </div>
          </div>

          {bundleProducts.map((item) => {
            const checked = selectedBundleIds.includes(item.id);
            const pricing = getDiscountPricing(item.price,item.sku);
            const itemOffer = hasMarketplaceOffer(item.sku);
            return (
              <label key={item.id} className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 transition-colors ${checked ? "border-copper bg-white" : "border-hair bg-white/60"}`}>
                <input type="checkbox" checked={checked} onChange={() => toggleBundleProduct(item.id)} className="h-5 w-5 shrink-0 accent-[#006584]" />
                <span className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg border border-hair bg-white">
                  {item.image ? <Image src={galleryUrl(item.image)} alt="" fill className="object-contain" sizes="56px" /> : <PackagePlus size={19} className="absolute inset-0 m-auto text-copper" />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-bold leading-snug text-ink">{item.name}</span>
                  <span className="mt-1 flex flex-wrap items-center gap-1.5 text-xs">
                    {itemOffer && <span className="text-muted line-through">{formatCOP(pricing.original)}</span>}
                    <strong className="text-copper">{formatCOP(pricing.current)}</strong>{itemOffer && <span className="text-green">Te ahorras {formatCOP(pricing.savings)}</span>}
                  </span>
                </span>
              </label>
            );
          })}

          <div className="mt-3 rounded-xl bg-white p-4">
            {bundleSavings > 0 && <div className="mb-1 flex items-center justify-between gap-3 text-sm text-green"><span>Ahorro web del paquete</span><strong>-{formatCOP(bundleSavings)}</strong></div>}
            <div className="flex items-end justify-between gap-3"><span className="text-sm font-bold text-slate-dark">Total de la combinación</span><strong className="font-display text-2xl text-[#006584]">{formatCOP(bundleCurrent)}</strong></div>
            <p className="mt-1 text-[11px] leading-relaxed text-muted">El ahorro corresponde a las ofertas web vigentes; no se añade un descuento ficticio por agrupar.</p>
          </div>

          <button type="button" onClick={addBundle} disabled={!canOrder || selectedBundleProducts.length === 0}
            className="flex min-h-14 w-full items-center justify-center gap-2 rounded-xl bg-green px-4 text-sm font-black uppercase text-white shadow-sm transition-colors hover:bg-green/90 disabled:cursor-not-allowed disabled:opacity-40">
            <PackagePlus size={19} aria-hidden="true" /> Agregar combinación al pedido
          </button>
          <p className="text-center text-[11px] leading-relaxed text-muted">Revisa el detalle de tu pedido antes de pagar.</p>
        </div>
      </section>
    )}
    <button type="button" onClick={handleAdd} disabled={!canOrder}
      className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] left-4 right-[6.75rem] z-[80] flex min-h-14 items-center justify-center gap-2 rounded-xl bg-[#06141e] px-3 text-left text-white shadow-2xl transition-colors hover:bg-[#005f79] disabled:cursor-not-allowed disabled:opacity-50 md:hidden"
      aria-label={!canOrder ? "Producto agotado" : `Agregar ${displayName} al pedido`}>
      <ShoppingCart size={20} className="shrink-0" aria-hidden="true" />
      <span className="min-w-0">
        <span className="block truncate text-sm font-black uppercase">{!canOrder ? "Agotado" : "Agregar al carrito"}</span>
        <span className="block truncate text-[11px] font-semibold text-white/90">{formatCOP(offer.current)}{sel ? ` · ${sel.name}` : ""}</span>
      </span>
    </button>
    </>
  );
}

