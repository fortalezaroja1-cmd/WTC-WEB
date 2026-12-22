import {kitCover,kitGallery} from "@/lib/combos";
import {QuoteAdd} from "@/components/store/RollCart";
import {rolls} from "@/lib/rolls";
import {RollDetails} from "@/components/store/RollDetails";
import { brandLight } from "@/lib/brand-light";
import { ComboSuggestion } from "@/components/store/ComboSuggestion";
import { galleryUrl } from "@/lib/gallery-url";
import { prisma } from "@/lib/db";
import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, CheckCircle2, ChevronRight, CreditCard, HelpCircle, Home, MessageCircle, Package, Search, ShieldCheck, Truck } from "lucide-react";
import { AddToCart } from "@/components/store/AddToCart";
import { ProductCard } from "@/components/store/ProductCard";
import { ProductGallery } from "@/components/store/ProductGallery";
import { ProductViewTracker } from "@/components/store/ProductViewTracker";
import { StoreRating } from "@/components/store/StoreRating";
import { CustomerReviews } from "@/components/store/CustomerReviews";
import { minimumMessage, formatCOP, getCatalogStock, getDiscountPricing, getVariantStock, hasMarketplaceOffer, isInventoryTracked, isImported, quoteOnly, rangePrice } from "@/lib/utils";

function getBenefitFirstCopy(sku: string, variants: Array<{ name: string }>) {
  const match = sku.match(/^WT-AL-(10|12|14)$/);
  if (!match) return null;

  const gauge = match[1];
  const colors = variants
    .map((variant) => variant.name.replace(/^Color\s+/i, "").trim())
    .filter(Boolean);
  const colorList = colors.length > 2
    ? `${colors.slice(0, -1).join(", ")} o ${colors.at(-1)}`
    : colors.join(" o ");
  const colorBenefit = colors.length > 0
    ? `${colorList}: selecciona el color antes de agregar y evita errores en el pedido.`
    : "Referencia claramente identificada para que confirmes calibre y presentación antes de agregar.";

  return {
    intro: `Avanza con una referencia clara desde el primer corte: un rollo de 100 m de alambre de cobre calibre ${gauge} AWG, listo para desenrollar, medir y organizar tu instalación según el diseño eléctrico.`,
    bullets: [
      "100 m en un solo rollo: planifica recorridos y cantidades sin depender de tramos sueltos.",
      `Calibre ${gauge} AWG y aislamiento THHN visibles: confirma en segundos que coincide con tu lista.`,
      colorBenefit,
    ],
  };
}

export default async function ProductoPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if(slug==="cable-9-hilos-aleacion-100-m")redirect("/productos/cable-andes-7-hilos-12-100-m");
  
  const product = await prisma.product.findUnique({
    where: { slug },
    include: {
      brand: true,
      category: true,
      subcategory: true,
      variants: { where: { active: true }, orderBy: { order: "asc" } },
      images: { orderBy: { order: "asc" } },
      specs: { orderBy: { order: "asc" } },
    },
  });

  if (!product || product.status !== "PUBLISHED"){
    const roll=rolls.find(r=>r.mode==="aluminio"&&r.slug===slug);
    if(roll)return <><ProductViewTracker sku={roll.sku} name={roll.name} value={0}/><RollDetails roll={roll}/></>;
    notFound();
  }

  if(product.sku===rolls[0].sku){
    const prices=Object.fromEntries(product.variants.map(v=>[v.name,getDiscountPricing(Number(v.price),product.sku).current]));
    const value=product.variants.length?Math.min(...Object.values(prices)):getDiscountPricing(Number(product.price),product.sku).current;
    return <><ProductViewTracker sku={product.sku} name={product.name} value={value}/><RollDetails roll={{...rolls[0],name:product.name,description:product.description||"",prices,
      info:product.specs.map(({key,value})=>({key,value})),photos:product.images.map(i=>i.url),
      amount:value}}/></>;
  }
  const [settings, relatedProducts, bundleProducts] = await Promise.all([
    prisma.siteSetting.findMany(),
    prisma.product.findMany({
      where: { status: "PUBLISHED", categoryId: product.categoryId, id: { not: product.id } },
      include: { brand: true, variants: { where: { active: true } }, images: { orderBy: { order: "asc" }, take: 1 } },
      orderBy: [{ featured: "desc" }, { name: "asc" }],
      take: 8,
    }),
    product.category.slug === "cables-y-alambres"
      ? prisma.product.findMany({
          where: {
            status: "PUBLISHED",
            category: { slug: "accesorios-electricos" },
            price: { not: null },
            stock: { gt: 0 },
            variants: { none: { active: true } },
          },
          include: { images: { orderBy: { order: "asc" }, take: 1 } },
          orderBy: [{ featured: "desc" }, { price: "asc" }],
          take: 2,
        })
      : Promise.resolve([]),
  ]);

  const cfg: Record<string, string> = {};
  settings.forEach((setting) => (cfg[setting.key] = setting.value));
  const whatsapp = cfg.whatsapp || "573143506623";
  const gallery=kitGallery(product.sku,slug);
  const mainImage = gallery?.[0]||product.images[0]?.url||null;
  const viewPrice = product.variants.length > 0 ? Math.min(...product.variants.map((variant) => Number(variant.price))) : Number(product.price) || 0;
  const quoteUrl = `https://wa.me/${whatsapp}?text=${encodeURIComponent(`Hola Wired Technology, quiero cotizar por volumen: ${product.name} (${product.sku}).`)}`;
  const offer = getDiscountPricing(viewPrice,product.sku);
  const showOffer = hasMarketplaceOffer(product.sku);
  const benefitCopy = getBenefitFirstCopy(product.sku, product.variants);
  const suggestedProducts = relatedProducts.filter((related) => {
    const totalStock = getCatalogStock(related.stock, related.variants);
    return !isInventoryTracked(related.sku) || totalStock > 0;
  }).slice(0, 4);

  return (
    <>
      <ProductViewTracker sku={product.sku} name={product.name} value={offer.current} />
      <div className="mx-auto max-w-[1320px] px-4 py-5 sm:px-5 sm:py-7">
        <nav aria-label="Ruta del producto" className="mb-5 flex min-w-0 items-center gap-1.5 overflow-hidden text-xs text-muted">
          <Link href="/" className="inline-flex shrink-0 items-center gap-1 hover:text-copper"><Home size={13} /> Inicio</Link>
          <ChevronRight size={13} className="shrink-0" />
          <Link href={`/categorias/${product.category.slug}`} className="shrink-0 hover:text-copper">{product.category.name}</Link>
          <ChevronRight size={13} className="shrink-0" />
          <span className="truncate font-semibold text-slate-dark">{product.name}</span>
        </nav>

        <div className="grid grid-cols-1 items-start gap-7 lg:grid-cols-[1.08fr_.92fr] lg:gap-11">
          <div>
            <ProductGallery key={slug} slug={slug} brand={product.brand.name} productName={product.name} images={gallery?.map(url=>({url,alt:product.name}))??[...product.images.map((image) => ({ url: image.url, alt: image.alt })),...product.variants.flatMap(v=>v.image?[{url:v.image,alt:v.name}]:[])]} />

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-hair bg-white px-4 py-3">
              <div>
                <p className="text-sm font-bold">Opiniones de la tienda</p>
                <p className="mt-0.5 text-xs text-muted">Experiencias reales de clientes de Wired Technology.</p>
              </div>
              <a href="#opiniones" className="inline-block underline underline-offset-4"><StoreRating /></a>
            </div>

            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              {[
                { icon: CreditCard, title: "Pago seguro", text: "PSE o transferencia" },
                { icon: Truck, title: "Envío claro", text: "Valor antes de pagar" },
                { icon: ShieldCheck, title: "Garantía y devoluciones", text: "Caso ligado al pedido" },
              ].map(({ icon: Icon, title, text }) => <div key={title} className="rounded-xl border border-hair bg-white p-4"><Icon size={20} className="text-copper" /><p className="mt-2 text-xs font-bold">{title}</p><p className="mt-1 text-xs text-muted">{text}</p></div>)}
            </div>

            {suggestedProducts.length > 0 && (
              <section className="mt-6 hidden rounded-2xl border border-hair bg-white p-5 shadow-sm lg:block" aria-labelledby="desktop-suggestions-title">
                <div className="flex items-end justify-between gap-4">
                  <div>
                    <p className="font-mono text-[10px] font-bold uppercase tracking-[.16em] text-copper">Sigue armando tu pedido</p>
                    <h2 id="desktop-suggestions-title" className="mt-1 font-display text-2xl font-extrabold text-ink">Más referencias que pueden servirte</h2>
                    <p className="mt-1 text-xs text-muted">Compara calibres y presentaciones sin salir de esta ficha.</p>
                  </div>
                  <Link href={`/categorias/${product.category.slug}`} className="shrink-0 text-xs font-bold text-copper hover:underline">Ver todas</Link>
                </div>

                <div className="mt-5 grid grid-cols-2 gap-3">
                  {suggestedProducts.map((related) => {
                    const hasVariants = related.variants.length > 0;
                    const minPrice = hasVariants ? Math.min(...related.variants.map((variant) => Number(variant.price))) : Number(related.price) || 0;
                    const pricing = getDiscountPricing(minPrice,related.sku);
                    const relatedOffer = hasMarketplaceOffer(related.sku);
                    return (
                      <Link style={brandLight(related.brand.name)} key={related.id} href={`/productos/${related.slug}`} className="group overflow-hidden rounded-xl border border-hair bg-paper/30 transition-all hover:-translate-y-0.5 hover:border-copper/40 hover:bg-white hover:shadow-md">
                        <div className="relative h-40 overflow-hidden border-b border-hair bg-white">
                          {related.images[0]?.url ? (
                            <Image unoptimized={isImported(related.sku)} src={galleryUrl(kitCover(related.sku,related.slug)||related.images[0].url)} alt={related.name} fill className="object-contain p-2.5" sizes="300px" />
                          ) : (
                            <span className="absolute inset-0 flex items-center justify-center bg-paper"><Package size={50} strokeWidth={0.9} className="text-copper/55" /></span>
                          )}
                          {relatedOffer && <span className="absolute left-2 top-2 rounded bg-[#06141e] px-2 py-1 text-[9px] font-black uppercase text-white">Oferta -{pricing.discountPercent}%</span>}
                        </div>
                        <div className="p-3.5">
                          <p className="truncate font-mono text-[9px] uppercase tracking-wide text-muted">Ref. {related.sku}</p>
                          <h3 className="mt-1 line-clamp-2 min-h-10 font-display text-sm font-bold leading-snug text-ink">{related.name}</h3>
                          <div className="mt-2 flex flex-wrap items-baseline gap-x-2">
                            {relatedOffer && <span className="text-[10px] text-muted line-through">{formatCOP(pricing.original)}</span>}
                            <strong className="font-display text-lg text-[#006584]">{pricing.current?(rangePrice(related.sku)?"Desde ":"")+formatCOP(pricing.current):"Consultar"}</strong>
                          </div>
                          <p className="mt-0.5 text-[10px] text-muted">{hasVariants ? "Precio desde" : `Por ${related.unit}`}</p>
                          {isImported(related.sku) && !relatedOffer && <p className="text-xs text-green">Te ahorras $0</p>}{relatedOffer && <p className="mt-1 text-[11px] font-bold text-green">Te ahorras {formatCOP(pricing.savings)}</p>}
                          <span className="mt-3 flex min-h-10 w-full items-center justify-center gap-1.5 rounded-lg border border-ink bg-white text-xs font-bold text-ink transition-colors group-hover:border-copper group-hover:text-copper">Ver opciones <ArrowRight size={14} aria-hidden="true" /></span>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </section>
            )}
          </div>

          <div className="lg:sticky lg:top-24">
            {showOffer ? <div className="mb-4 flex items-center justify-between gap-3 rounded-md bg-[#06141e] px-4 py-2.5 text-white shadow-sm">
              <span className="text-xs font-black uppercase italic tracking-wide">Oferta -{offer.discountPercent}%</span>
              <span className="text-xs font-bold">Compra asistida</span>
            </div> : <div className="mb-4 rounded-md border border-hair bg-white px-4 py-2.5 text-xs font-bold text-slate-dark shadow-sm">{rangePrice(product.sku)?"Precio desde":viewPrice?"Precio final":"Precio por confirmar"}</div>}

            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-sm bg-[#EEF2F7] px-2 py-1 font-mono text-[10px] font-semibold uppercase text-slate-dark">Marca: {product.brand.name}</span>
              <span className="rounded-sm border border-hair bg-white px-2 py-1 font-mono text-[10px] uppercase text-muted">Ref. {product.sku}</span>
            </div>
            <h1 className="mb-3 mt-3 font-display text-[30px] font-extrabold leading-[1.08] tracking-tight md:text-[40px]">{product.name}</h1>
            <div className="mb-4"><a href="#opiniones" className="inline-block underline underline-offset-4"><StoreRating /></a></div>

            <ComboSuggestion key={product.sku} sku={product.sku} name={product.name} />
            {quoteOnly(product.sku) ? <div className="rounded-2xl border border-hair bg-white p-5">
              <p className="text-3xl font-bold text-copper">{viewPrice?(rangePrice(product.sku)?"Desde ":"")+formatCOP(offer.current):"Consultar precio"}</p>
              {showOffer && <div className="flex flex-wrap items-center gap-2"><del className="text-muted">{formatCOP(offer.original)}</del><strong className="text-green">Te ahorras {formatCOP(offer.savings)}</strong></div>}
              <p className="mt-2 rounded-lg bg-cyan-50 p-3 text-sm">{minimumMessage}</p><p className="my-3 text-sm">{rangePrice(product.sku)?"Precio y ahorro de la presentación de menor valor. Confirma tu medida y disponibilidad por WhatsApp.":"Confirma la referencia, el precio y la disponibilidad antes de pagar."}</p>
              <QuoteAdd sku={product.sku}/>
              <a target="_blank" rel="noreferrer" href={`https://wa.me/${whatsapp}?text=${encodeURIComponent("Hola Wired, me interesa "+product.name+" ("+product.sku+"). ¿Qué opciones y precios tienen disponibles?")}`} className="block py-3 text-center text-sm font-semibold underline">Consultar por WhatsApp</a>
            </div> : (
            <AddToCart productId={product.id} productName={product.name} productSku={product.sku} productSlug={product.slug} productUnit={product.unit} productImage={mainImage} price={product.variants.length === 0 ? Number(product.price) || 0 : undefined} stock={product.variants.length === 0 ? product.stock : undefined} variants={product.variants.length > 0 ? product.variants.map((variant) => ({ id: variant.id, name: variant.name, sku: variant.sku, price: Number(variant.price), stock: getVariantStock(product.stock, variant), image: variant.image })) : undefined} bundleProducts={bundleProducts.filter(item=>!quoteOnly(item.sku)).map((item) => ({ id: item.id, name: item.name, sku: item.sku, slug: item.slug, price: Number(item.price) || 0, stock: item.stock, image: kitCover(item.sku,item.slug)||item.images[0]?.url || null }))} whatsapp={whatsapp} />
            )}

            {benefitCopy ? (
              <div className="mb-5 mt-5">
                <p className="text-[15px] font-medium leading-relaxed text-slate-dark">{benefitCopy.intro}</p>
                <ul className="mt-4 space-y-2.5">
                  {benefitCopy.bullets.map((benefit) => (
                    <li key={benefit} className="flex items-start gap-2.5 text-sm leading-relaxed text-slate-dark">
                      <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-green" aria-hidden="true" />
                      <span>{benefit}</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-4 border-l-2 border-copper/40 pl-3 text-xs leading-relaxed text-muted"><span className="font-bold text-slate-dark">Ficha rápida:</span> {product.description}</p>
              </div>
            ) : (
              <p className="mb-5 mt-5 text-[15px] leading-relaxed text-slate-dark">{product.description || `Referencia de ${product.category.name} disponible para agregar al pedido. Revisa la presentación, el precio y la disponibilidad antes de confirmar.`}</p>
            )}

            <div className="mb-5 rounded-xl border border-copper/25 bg-[#effbff] p-4">
              <div className="flex gap-3"><HelpCircle size={21} className="mt-0.5 shrink-0 text-copper" /><div><p className="font-bold">Evita comprar la referencia equivocada</p><p className="mt-1 text-sm leading-relaxed text-slate-dark">Confirma calibre, presentación y cantidad. Si no estás seguro, solicita asesoría antes de agregar.</p></div></div>
            </div>

            <a href={quoteUrl} target="_blank" rel="noreferrer" className="mt-3 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border-2 border-green bg-white px-4 text-sm font-bold text-green hover:bg-green-50"><MessageCircle size={18} /> Cotizar cantidad o compra por volumen</a>

            <div className="mt-5 grid gap-3 rounded-2xl border border-hair bg-white p-4 text-sm shadow-sm">
              <div className="flex items-start gap-3"><Truck size={19} className="mt-0.5 shrink-0 text-green" /><div><p className="font-bold">Envío calculado antes de pagar</p><p className="mt-0.5 text-xs text-muted">La tarifa urbana depende del destino y de los productos adicionales. Envío gratis desde $999.900 después de descuentos.</p></div></div>
              <div className="flex items-start gap-3"><CreditCard size={19} className="mt-0.5 shrink-0 text-green" /><div><p className="font-bold">Pago seguro</p><p className="mt-0.5 text-xs text-muted">PSE o transferencia bancaria mediante la pasarela habilitada.</p></div></div>
              <div className="flex items-start gap-3"><ShieldCheck size={19} className="mt-0.5 shrink-0 text-green" /><div><p className="font-bold">Pedido revisado</p><p className="mt-0.5 text-xs text-muted">Verificamos referencia, cantidades e inventario antes de cobrar.</p></div></div>
            </div>
          </div>
        </div>

        <div className="mt-12 grid gap-6 lg:grid-cols-[1.1fr_.9fr]">
          <section className="rounded-2xl border border-hair bg-white p-6 sm:p-8">
            <div className="font-mono text-[11px] font-semibold uppercase tracking-[.16em] text-copper">Comprueba que sea la referencia correcta</div>
            <h2 className="mt-2 font-display text-2xl font-bold">Datos técnicos del producto</h2>
            <p className="mt-3 text-sm leading-relaxed text-muted">Compara primero los datos clave y revisa después la tabla completa. La referencia, presentación y variante deben coincidir con lo que necesitas.</p>
            {product.specs.length > 0 ? (
              <>
                <div className="mt-6 grid gap-3 sm:grid-cols-2">
                  {product.specs.slice(0, 4).map((spec) => (
                    <div key={`highlight-${spec.id}`} className="rounded-xl border border-copper/20 bg-[#edfaff] p-4">
                      <p className="font-mono text-[10px] font-semibold uppercase tracking-[.12em] text-copper">{spec.key}</p>
                      <p className="mt-1.5 text-sm font-bold leading-snug text-slate-dark">{spec.value}</p>
                    </div>
                  ))}
                </div>
                <h3 className="mt-7 font-display text-lg font-bold">Ficha técnica completa</h3>
                <div className="mt-3 overflow-hidden rounded-xl border border-hair">
                  <table className="w-full text-sm"><tbody>{product.specs.map((spec) => <tr key={spec.id} className="border-b border-hair last:border-0 odd:bg-white even:bg-paper/55"><td className="w-[42%] px-3 py-3 font-mono text-[11px] text-muted sm:w-[190px] sm:text-xs">{spec.key}</td><td className="px-3 py-3 font-medium leading-relaxed">{spec.value}</td></tr>)}</tbody></table>
                </div>
                <p className="mt-4 text-xs leading-relaxed text-muted">Información comercial basada en la referencia publicada y en los datos suministrados por el proveedor. Para instalaciones eléctricas, confirma compatibilidad, capacidad y certificación aplicable antes de instalar.</p>
              </>
            ) : <div className="mt-6 rounded-xl bg-paper p-4 text-sm text-muted">Esta referencia todavía no tiene especificaciones adicionales publicadas. Confírmalas con un asesor antes de cerrar el pedido.</div>}
          </section>

          <section className="rounded-2xl bg-graphite p-6 text-white sm:p-8">
            <div className="font-mono text-[11px] font-semibold uppercase tracking-[.16em] text-copper-bright">Cómo comprar</div>
            <h2 className="mt-2 font-display text-2xl font-bold">Del producto a la confirmación</h2>
            <ol className="mt-6 space-y-5">
              {[
                ["1", "Elige la variante", "Selecciona presentación y cantidad disponibles."],
                ["2", "Agrega al pedido", "Puedes seguir comprando o pasar al checkout."],
                ["3", "Elige cómo pagar", "Paga en línea con Iion Pay al confirmar el total, elige contraentrega o solicita una transferencia."],
              ].map(([number, title, text]) => <li key={number} className="flex gap-4"><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-copper font-bold">{number}</span><div><h3 className="font-bold">{title}</h3><p className="mt-1 text-sm leading-relaxed text-white/65">{text}</p></div></li>)}
            </ol>
            <Link href="/productos" className="mt-7 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-white/20 font-bold hover:border-copper"><Search size={18} /> Buscar otra referencia</Link>
          </section>
        </div>
      </div>

      {benefitCopy && <section id="video-alambre" className="mx-auto max-w-[1060px] scroll-mt-36 px-5 py-8">
        <div className="grid items-center overflow-hidden rounded-3xl bg-[#dff8ff] md:grid-cols-2">
          <div className="p-7 sm:p-10">
            <p className="text-xs font-bold uppercase tracking-[.14em] text-copper">Desde nuestra bodega</p>
            <h2 className="mt-3 font-display text-4xl font-bold">Así empacamos tu alambre</h2>
            <p className="mt-4 text-slate-dark">Aquí puedes ver cómo agrupamos los rollos para el envío. El color y el calibre dependen de la referencia que elijas.</p>
            <Link href="/#videos" className="mt-5 inline-block font-bold underline underline-offset-4">Ver cómo empacamos</Link>
          </div>
          <video controls playsInline muted loop preload="none" width="480" height="600" aria-label="Empaque de rollos de alambre en Wired" className="w-full" poster="/videos/bolsa.jpg" src="/videos/bolsa.mp4" />
        </div>
      </section>}
      <CustomerReviews context={[product.name,product.brand.name,product.category.slug].join(" ")} />

      {suggestedProducts.length > 0 && (
        <section className="mx-auto max-w-[1240px] px-5 pb-10 pt-8 lg:hidden">
          <div className="flex items-end justify-between gap-4"><div><div className="font-mono text-[11px] font-semibold uppercase tracking-[.16em] text-copper">Sigue comparando</div><h2 className="mt-2 font-display text-3xl font-bold">Otras referencias de {product.category.name}</h2></div><Link href={`/categorias/${product.category.slug}`} className="hidden text-sm font-bold text-copper hover:underline sm:block">Ver toda la categoría</Link></div>
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {suggestedProducts.map((related) => {
              const hasVariants = related.variants.length > 0;
              const minPrice = hasVariants ? Math.min(...related.variants.map((variant) => Number(variant.price))) : Number(related.price) || 0;
              const totalStock = getCatalogStock(related.stock, related.variants);
              return <ProductCard key={related.id} slug={related.slug} name={related.name} sku={related.sku} brand={related.brand.name} image={kitCover(related.sku,related.slug)||related.images[0]?.url || null} price={minPrice} hasVariants={hasVariants} unit={related.unit} totalStock={totalStock} />;
            })}
          </div>
        </section>
      )}
    </>
  );
}
