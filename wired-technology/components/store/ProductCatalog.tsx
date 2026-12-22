"use client";
import {kitGallery,kitFor,kitCount} from "@/lib/combos";

import {QuoteAdd} from "./RollCart";
import {RollPicker} from "./RollCart";

import {CatalogGallery} from "./ProductGallery";
import {rolls} from "@/lib/rolls";
import { brandLight } from "@/lib/brand-light";
import { galleryUrl } from "@/lib/gallery-url";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Download, LoaderCircle, Package, Plus, Search, SlidersHorizontal, ShoppingCart } from "lucide-react";
import { MIN_PRODUCTS, formatCOP, getDiscountPricing, getPublicPrice, hasMarketplaceOffer, isInventoryTracked, isImported, quoteOnly, rangePrice } from "@/lib/utils";
import { useCart } from "@/components/store/CartProvider";
import { trackMetaEvent } from "@/lib/meta-events";
import { StoreRating } from "@/components/store/StoreRating";

export interface CatalogProduct {
  id: string;
  slug: string;
  name: string;
  sku: string;
  brand: string;
  category: string;
  description: string;
  image: string | null;
  images?:string[];
  price: number;
  hasVariants: boolean;
  unit: string;
  totalStock: number;
}

interface Props {
  products: CatalogProduct[];
  initialQuery?: string;
  title?:string;
}

async function loadImageAsJpeg(url: string) {
  const proxyUrl = url.startsWith("/api/") ? url : `/api/catalog-image?url=${encodeURIComponent(url)}`;
  const optimizedUrl = `/_next/image?url=${encodeURIComponent(url)}&w=900&q=78`;
  let response = await fetch(proxyUrl, { cache: "no-store" });
  if (!response.ok) response = await fetch(optimizedUrl, { cache: "no-store" });
  if (!response.ok) throw new Error(`No se pudo cargar la imagen (${response.status})`);

  const blob = await response.blob();
  if (!blob.type.startsWith("image/")) throw new Error("El archivo recibido no es una imagen");
  const objectUrl = URL.createObjectURL(blob);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new window.Image();
      element.onload = () => resolve(element);
      element.onerror = () => reject(new Error("No se pudo procesar la imagen"));
      element.src = objectUrl;
    });
    const maxWidth = 900;
    const maxHeight = 700;
    const scale = Math.min(1, maxWidth / img.naturalWidth, maxHeight / img.naturalHeight);
    const width = Math.max(1, Math.round(img.naturalWidth * scale));
    const height = Math.max(1, Math.round(img.naturalHeight * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("No se pudo preparar la imagen");
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);
    return { data: canvas.toDataURL("image/jpeg", 0.84), width, height };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function normalizeSearch(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("es")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

const shownPrice=(p:CatalogProduct)=>rolls.find(r=>r.sku===p.sku)?.amount??getPublicPrice(p.price,p.sku);
export function ProductCatalog({ products:sourceProducts,title, initialQuery = "" }: Props) {
  const products=useMemo(()=>sourceProducts.map(p=>{
    const images=kitGallery(p.sku,p.slug);
    return images?{...p,images,image:images[0]}:p;
  }),[sourceProducts]);
  const { addItem, recommendations } = useCart();
  const [selected, select] = useState("");
  const [option, choose] = useState("");
  const [units, quantity] = useState(1);
  const chosen = recommendations.find(p=>p.id === selected);
  const variant = chosen?.variants.find(v=>v.id === option);
  const limit = variant && isInventoryTracked(variant.sku) ? Math.min(999,variant.stock) : 999;
  const [views,setViews]=useState<Record<string,{view:number;color:number}>>({});
  const [shown, show] = useState(36);
  const [cap,budget]=useState<number|null>(null);
  const [query, setQuery] = useState(initialQuery);
  const [activeCategory, setActiveCategory] = useState("Todos");

  // La búsqueda del encabezado también funciona cuando ya estamos en /productos.
  useEffect(() => {
    setQuery(initialQuery);budget(null);
    setActiveCategory("Todos");
  }, [initialQuery]);
  const [generating, setGenerating] = useState(false);
  const [progress, setProgress] = useState(0);

  const categoryCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const product of products) counts.set(product.category, (counts.get(product.category) || 0) + 1);
    return Array.from(counts.entries()).sort((a, b) => a[0].localeCompare(b[0], "es"));
  }, [products]);

  useEffect(()=>show(36),[query,activeCategory,cap]);
  const matched = useMemo(() => {
    const needle = normalizeSearch(query);
    return products.filter((product) => {
      if (activeCategory !== "Todos" && product.category !== activeCategory) return false;
      if (!needle) return true;
      const haystack=normalizeSearch(
        [product.name, product.sku, product.brand, product.category, product.description].join(" "),
      );
      return haystack.includes(needle)||needle.split(" ").every(word=>haystack.split(" ").includes(word));
    });
  }, [products, query, activeCategory]);

  const ceiling=Math.max(1,...matched.map(shownPrice));
  const maximum=Math.min(cap??ceiling,ceiling);
  const filteredProducts=cap===null?matched:matched.filter(p=>shownPrice(p)>0&&shownPrice(p)<=maximum);
  const quickAdd = (product: CatalogProduct) => {
    if ((isInventoryTracked(product.sku) && product.totalStock <= 0) || product.hasVariants) return;
    addItem({
      productId: product.id,
      variantId: null,
      name: product.name,
      sku: product.sku,
      price: product.price,
      qty: 1,
      image: product.image,
      slug: product.slug,
    });
    trackMetaEvent("AddToCart", {
      content_ids: [product.sku],
      content_type: "product",
      content_name: product.name,
      value: getPublicPrice(product.price,product.sku),
      currency: "COP",
      num_items: 1,
    });
  };

  const downloadCatalog = async () => {
    if (generating || products.length === 0) return;
    setGenerating(true);
    setProgress(0);

    try {
      const { jsPDF } = await import("jspdf");
      const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4", compress: true });
      const pageWidth = 210;
      const cardWidth = 91;
      const cardHeight = 121;
      const slots = [
        { x: 12, y: 27 }, { x: 107, y: 27 }, { x: 12, y: 157 }, { x: 107, y: 157 },
      ];

      const drawPageFrame = (pageNumber: number) => {
        doc.setFillColor(20, 24, 31);
        doc.rect(0, 0, pageWidth, 20, "F");
        doc.setTextColor(255, 255, 255);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(13);
        doc.text("WIRED TECHNOLOGY", 12, 12.5);
        doc.setTextColor(198, 123, 66);
        doc.setFont("helvetica", "normal");
        doc.setFontSize(8.5);
        doc.text("CATALOGO DE PRODUCTOS", 198, 12.5, { align: "right" });
        doc.setTextColor(107, 116, 128);
        doc.setFontSize(7.5);
        doc.text(`Pagina ${pageNumber}`, 198, 291, { align: "right" });
      };

      drawPageFrame(1);
      for (let i = 0; i < products.length; i++) {
        if (i > 0 && i % 4 === 0) {
          doc.addPage();
          drawPageFrame(Math.floor(i / 4) + 1);
        }
        const product = products[i];
        const { x, y } = slots[i % 4];
        doc.setDrawColor(228, 231, 235);
        doc.setFillColor(255, 255, 255);
        doc.roundedRect(x, y, cardWidth, cardHeight, 2.5, 2.5, "FD");
        doc.roundedRect(x + 3, y + 4, cardWidth - 6, 68, 2, 2, "F");

        if (product.image) {
          try {
            const image = await loadImageAsJpeg(product.image);
            const boxWidth = cardWidth - 8;
            const boxHeight = 64;
            const ratio = Math.min(boxWidth / image.width, boxHeight / image.height);
            const drawWidth = image.width * ratio;
            const drawHeight = image.height * ratio;
            doc.addImage(image.data, "JPEG", x + (cardWidth - drawWidth) / 2, y + 6 + (boxHeight - drawHeight) / 2, drawWidth, drawHeight, undefined, "FAST");
          } catch {
            doc.setTextColor(107, 116, 128);
            doc.setFontSize(8);
            doc.text("Imagen no disponible", x + cardWidth / 2, y + 39, { align: "center" });
          }
        } else {
          doc.setTextColor(107, 116, 128);
          doc.setFontSize(8);
          doc.text("Sin imagen", x + cardWidth / 2, y + 39, { align: "center" });
        }

        doc.setFillColor(20, 24, 31);
        doc.roundedRect(x + 6, y + 75, 34, 7, 1.5, 1.5, "F");
        doc.setTextColor(255, 255, 255);
        doc.setFontSize(6.5);
        doc.text(doc.splitTextToSize(product.category, 30)[0] || product.category, x + 9, y + 79.8);
        doc.setTextColor(22, 27, 34);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(10.5);
        const nameLines = doc.splitTextToSize(product.name, cardWidth - 12).slice(0, 2);
        doc.text(nameLines, x + 6, y + 89);
        doc.setFont("helvetica", "normal");
        doc.setTextColor(107, 116, 128);
        doc.setFontSize(7.2);
        const description = product.description || `${product.brand} · ${product.sku}`;
        doc.text(doc.splitTextToSize(description, cardWidth - 12).slice(0, 2), x + 6, y + 89 + Math.max(1, nameLines.length) * 4.6 + 2.5);
        doc.setTextColor(198, 123, 66);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(13);
        doc.text(product.price ? (rangePrice(product.sku)?"Desde ":"")+formatCOP(getPublicPrice(product.price,product.sku)) : "Consultar", x + 6, y + cardHeight - 8);
        doc.setTextColor(107, 116, 128);
        doc.setFont("helvetica", "normal");
        doc.setFontSize(6.8);
        doc.text(product.hasVariants ? "Desde" : `Por ${product.unit}`, x + cardWidth - 6, y + cardHeight - 8, { align: "right" });
        setProgress(i + 1);
      }
      doc.save("Catalogo-Wired-Technology.pdf");
    } catch (error) {
      console.error("Error generando catalogo:", error);
      alert("No se pudo generar el catálogo. Intenta nuevamente.");
    } finally {
      setGenerating(false);
      setProgress(0);
    }
  };

  return (
    <>
      <section className="bg-graphite text-white border-b border-slate-dark">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-5 py-5 sm:py-8">
          <div className="flex flex-col lg:flex-row lg:items-center gap-3 lg:justify-between mb-5">
            <div>
              <div className="font-mono text-[11px] tracking-[.16em] uppercase text-neon font-semibold mb-2">Catálogo Wired Technology</div>
              <h1 className="font-display text-3xl md:text-4xl font-bold tracking-tight">{title||"Productos"}</h1>
              <p className="text-base text-white/80 mt-2">Busca, elige y agrega los productos que necesitas. Hay {products.length} referencias en el catálogo.</p>
            </div>
            <button type="button" onClick={downloadCatalog} disabled={generating || products.length === 0} className="inline-flex items-center justify-center gap-2 rounded-lg bg-copper px-5 py-3 font-semibold text-sm text-white hover:bg-copper-bright transition-colors disabled:opacity-60 disabled:cursor-wait">
              {generating ? <LoaderCircle size={17} className="animate-spin" /> : <Download size={17} />}
              {generating ? `Generando ${progress}/${products.length}` : "Descargar catálogo"}
            </button>
          </div>

          <div className="relative mb-4">
            <Search size={19} className="absolute left-4 top-1/2 -translate-y-1/2 text-graphite" />
            <input value={query} onChange={(event) => {budget(null);setQuery(event.target.value)}} placeholder="Buscar producto, calibre, referencia o marca..." aria-label="Buscar por producto, calibre, referencia o marca" type="search" className="w-full rounded-xl border border-slate-dark bg-white pl-12 pr-4 min-h-14 text-base text-ink placeholder:text-muted focus:outline-none focus:border-copper" />
          </div>

          {!title&&<div className="flex gap-2 overflow-x-auto pb-1">
            <button type="button" onClick={() => {budget(null);setActiveCategory("Todos")}} className={`shrink-0 min-h-12 rounded-full border px-4 py-2 font-semibold text-sm transition-colors ${activeCategory === "Todos" ? "border-copper bg-copper text-white" : "border-slate-dark bg-graphite-2 text-slate-200 hover:border-copper hover:text-white"}`}>Todos ({products.length})</button>
            {categoryCounts.map(([category, count]) => (
              <button type="button" key={category} onClick={() => {budget(null);setActiveCategory(category)}} className={`shrink-0 min-h-12 rounded-full border px-4 py-2 font-semibold text-sm transition-colors ${activeCategory === category ? "border-copper bg-copper text-white" : "border-slate-dark bg-graphite-2 text-slate-200 hover:border-copper hover:text-white"}`}>{category} ({count})</button>
            ))}
          </div>}
        </div>
      </section>

      <section className="max-w-[1380px] mx-auto px-4 sm:px-5 py-6">
        {ceiling>1&&<div className="mb-5 flex flex-wrap items-center gap-x-6 gap-y-2 rounded-2xl border border-hair bg-white px-5 py-3">
          <label htmlFor="wired-budget" className="font-bold text-graphite">Precio máximo</label>
          <input type="range" id="wired-budget" aria-valuetext={formatCOP(maximum)} className="h-8 w-full min-w-[150px] flex-1 cursor-pointer accent-[#007f9b]" min={0} max={ceiling} step={1} value={maximum} onChange={e=>budget(Number(e.target.value)===ceiling?null:Number(e.target.value))}/>
          <label className="inline-flex items-center gap-2 text-sm font-bold text-[#006584]">$ <input aria-label="Presupuesto en pesos" inputMode="numeric" className="w-32 rounded-lg border border-hair p-2 text-base" value={maximum.toLocaleString("es-CO")} onChange={e=>{const n=Number(e.target.value.replace(/\D/g,""));budget(n>=ceiling?null:n)}}/></label>
          <button type="button" className="text-sm font-semibold underline" onClick={()=>budget(null)}>Sin límite</button>
        </div>}
        <div className="flex items-center justify-between gap-4 mb-5">
          <p className="font-mono text-xs text-muted">Mostrando {Math.min(shown,filteredProducts.length)} de {filteredProducts.length} productos</p>
          {(cap!==null || query || activeCategory !== "Todos") && <button type="button" onClick={() => { budget(null);setQuery(""); setActiveCategory("Todos"); }} className="font-mono text-xs text-copper font-semibold hover:underline">Limpiar filtros</button>}
        </div>

        {filteredProducts.length === 0 ? (
          <div className="rounded-xl border border-hair bg-card py-16 px-4 text-center text-base text-muted">No encontramos productos con esa búsqueda. Intenta escribir un nombre más corto o una referencia.</div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filteredProducts.slice(0,shown).map((product) => {
              const roll=rolls.find(r=>r.sku===product.sku);
              const selectedView=views[product.slug]||{view:0,color:0};
              function chooseView(view:number){
                setViews(prev=>({...prev,[product.slug]:{view,color:roll&&view<roll.colors.length?view:selectedView.color}}));
              }
              const offer = getDiscountPricing(product.price,product.sku);
              const showOffer = !roll&&hasMarketplaceOffer(product.sku);
              const inventoryTracked = isInventoryTracked(product.sku);
              const canOrder = !inventoryTracked || product.totalStock > 0;
              const lowStock = product.totalStock > 0 && product.totalStock <= 10;
              return (
              <article style={brandLight(product.brand)} key={product.id} className="group flex h-full flex-col overflow-hidden rounded-[24px] border border-hair bg-white p-2 shadow-sm transition-all hover:-translate-y-0.5 hover:border-copper/40 hover:shadow-lg">
                  <div className="relative aspect-square overflow-hidden rounded-[18px] bg-white">
                    <CatalogGallery current={roll?selectedView.view:undefined} onView={roll?chooseView:undefined} slug={product.slug} urls={product.images??(product.image?[product.image]:[])} name={product.name}/>
                    {showOffer && <span className="pointer-events-none absolute left-0 top-0 bg-neon px-2.5 py-1.5 text-[10px] font-black uppercase tracking-wide text-graphite shadow-sm">Oferta -{offer.discountPercent}%</span>}
                    <span className="pointer-events-none absolute right-2 top-2 max-w-[52%] truncate rounded-sm bg-graphite/90 px-2 py-1 font-mono text-[9px] font-semibold uppercase text-white shadow-sm">{kitFor(product.sku)?kitCount(product.sku)+(product.sku.endsWith("1")?" pares":" unidades"):product.category}</span>

                  </div>

                <Link href={"/productos/"+product.slug} className="block">
                  <div className="px-3.5 pt-3.5 sm:px-4 sm:pt-4">
                    <div className="mb-1.5 truncate font-mono text-[10px] uppercase tracking-wide text-muted">Ref. {product.sku}</div>
                    <h2 className="line-clamp-2 min-h-[42px] font-display text-base font-bold leading-snug text-ink sm:text-lg">{product.name}</h2>
                  </div>
                </Link>

                {roll?<div className="mt-auto space-y-2 p-3.5"><strong className="text-xl text-[#006584]">{roll.amount?formatCOP(roll.amount)+" · Precio previsto":"Consultar precio"}</strong><p className="text-sm">{roll.amount?"100 m · 4 colores · Venta pendiente":"3 colores · Disponibilidad por confirmar"}</p><p className="text-sm font-bold text-green">Envío incluido</p><RollPicker compact roll={roll} index={selectedView.color} onView={chooseView}/><Link className="block py-2 text-center text-sm underline" href={"/productos/"+roll.slug+"?vista="+selectedView.view}>Ver las 5 imágenes →</Link></div>:<div className="flex flex-1 flex-col px-3.5 pb-3.5 pt-3 sm:px-4 sm:pb-4">
                  <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                    {showOffer && <span className="text-xs text-muted line-through decoration-alert/70">{formatCOP(offer.original)}</span>}
                    <span className="font-display text-xl font-extrabold tracking-tight text-[#006584] sm:text-[22px]">{offer.current?(rangePrice(product.sku)?"Desde ":"")+formatCOP(offer.current):"Consultar precio"}</span>
                  </div>
                  <div className="mt-0.5 text-[11px] font-medium text-muted">{product.hasVariants ? "Precio desde" : `Por ${product.unit}`}</div>{kitFor(product.sku)&&<p className="mt-1 text-xs font-bold text-green">Envío gratis para todo tu pedido</p>}
                  {showOffer && <div className="mt-1 text-xs font-bold text-green">Te ahorras {formatCOP(offer.savings)}</div>}
          {offer.current>0 && offer.current<MIN_PRODUCTS && <p className="mt-1 text-xs font-semibold text-copper">Combina productos · Mínimo {formatCOP(MIN_PRODUCTS)} por pedido</p>}
          {isImported(product.sku) && !showOffer && <p className="mt-1 text-xs font-bold text-green">Te ahorras $0</p>}

                  <div className="mt-3 border-t border-hair pt-3">
                    <div className={`text-[11px] font-bold uppercase tracking-wide ${canOrder ? (lowStock ? "text-[#006584]" : "text-green") : "text-alert"}`}>
                      {!inventoryTracked ? "Disponibilidad por confirmar" : !canOrder ? "Agotado" : lowStock ? `Solo hay ${product.totalStock} disponibles` : "Disponible"}
                    </div>
                    <div className="mt-2"><StoreRating compact /></div>
                  </div>

                  <div className="mt-auto pt-4">
                  {["WT-AL-10","WT-AL-12","WT-AL-14","WT-C7H-12"].includes(product.sku) ? (<Link href={"/productos/"+product.slug} className="flex min-h-11 w-full items-center justify-center rounded-lg bg-graphite text-sm font-bold text-white">Elegir versión</Link>) : quoteOnly(product.sku) ? (
                    <QuoteAdd sku={product.sku}/>
                  ) : !canOrder ? (
                    <button type="button" disabled className="min-h-11 w-full rounded-lg bg-paper text-sm font-bold text-muted">Agotado</button>
                  ) : product.hasVariants ? (
                    <button type="button" onClick={()=>{select(product.id);choose("");quantity(1)}} className="flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-graphite text-sm font-bold text-white hover:bg-copper"><SlidersHorizontal size={18}/> Agregar al carrito</button>
                  ) : (
                    <button type="button" onClick={() => quickAdd(product)} className="flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-graphite text-sm font-bold text-white transition-colors hover:bg-copper active:scale-[0.98]">
                      <ShoppingCart size={18} aria-hidden="true" /> Agregar al carrito
                    </button>
                  )}
                  </div>
                </div>}
              </article>
              );
            })}
          </div>
        )}
        {filteredProducts.length>shown && <button type="button" className="mx-auto mt-6 block rounded-full bg-graphite px-8 py-4 font-bold text-white" onClick={()=>show(n=>n+36)}>Ver más productos</button>}
      </section>
      {chosen && <dialog ref={el=>{if(el && !el.open)el.showModal()}} onClose={()=>select("")} aria-label="Elegir variante" className="m-auto w-[94vw] max-w-md rounded-2xl p-5 backdrop:bg-black/50">
        <div className="flex items-start justify-between gap-2"><h2 className="text-xl font-bold">{chosen.name}</h2><button onClick={()=>select("")} aria-label="Cerrar" className="px-3 py-1 text-xl">×</button></div>
        {(variant?.image || chosen.image) && <img src={galleryUrl(variant?.image || chosen.image || "")} alt="" className="my-3 h-36 w-full object-contain"/>}
        <p className="mb-3 font-bold">{variant ? formatCOP(getPublicPrice(variant.price)*units) : "Selecciona una variante"}</p>
        <div className="flex flex-wrap gap-2">{chosen.variants.map(v=><button key={v.id} aria-pressed={option===v.id} disabled={isInventoryTracked(v.sku)&&v.stock<=0} className="min-h-11 rounded-lg border px-3 text-sm aria-pressed:border-copper aria-pressed:bg-cyan-50 disabled:opacity-40" onClick={()=>{choose(v.id);quantity(1)}}>{v.name}</button>)}</div>
        <div className="my-4 flex items-center gap-4">Cantidad <button aria-label="Reducir" className="h-11 w-11 rounded-lg border" onClick={()=>quantity(Math.max(1,units-1))}>−</button>{units}<button aria-label="Aumentar" className="h-11 w-11 rounded-lg border" onClick={()=>quantity(Math.min(limit,units+1))}>+</button></div>
        <button disabled={!variant || units>limit} className="min-h-12 w-full rounded-xl bg-copper font-bold text-white disabled:opacity-50" onClick={()=>{
          if(!variant)return;
          addItem({productId:chosen.id,variantId:variant.id,name:chosen.name+" · "+variant.name,sku:variant.sku,price:variant.price,qty:units,image:variant.image||chosen.image,slug:chosen.slug});
          trackMetaEvent("AddToCart",{content_ids:[variant.sku],content_type:"product",value:getPublicPrice(variant.price)*units,currency:"COP",num_items:units});
          select("");
        }}>Agregar al carrito</button>
        <Link className="mt-4 block text-center text-sm underline" href={"/productos/"+chosen.slug}>Ver detalles</Link>
      </dialog>}
    </>
  );
}

