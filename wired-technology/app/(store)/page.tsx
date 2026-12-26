import {enabled as mercadoPago} from "@/lib/mp-checkout";
import {kitCover} from "@/lib/combos";
import { WiredClock } from "@/components/store/WiredClock";
import { galleryUrl } from "@/lib/gallery-url";
import { WiredCampaigns, CampaignBuy } from "@/components/store/WiredCampaigns";
import Image from "next/image";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { FeaturedProductsRail } from "@/components/store/FeaturedProductsRail";
import { CustomerReviews } from "@/components/store/CustomerReviews";
import { IionPaymentMethods } from "@/components/store/IionPaymentMethods";
import { StoreTrustTicker } from "@/components/store/StoreTrustTicker";
import { customerReviews } from "@/lib/customer-reviews";
import { cableCatalogHref } from "@/lib/storefront-navigation";
import { getCatalogStock, formatCOP, getPublicPrice } from "@/lib/utils";
import {
  ArrowRight,
  MessageCircle,
} from "lucide-react";

export const revalidate = 60;

type StorefrontSearchParams = {
  categoria?: string | string[];
  producto?: string | string[];
  utm_campaign?: string | string[];
  utm_content?: string | string[];
};

function getFirstParam(value?: string | string[]) {
  return Array.isArray(value) ? value[0] || "" : value || "";
}

function getHeroCopy(params: StorefrontSearchParams) {
  const intent = [params.categoria, params.producto, params.utm_campaign, params.utm_content]
    .map(getFirstParam)
    .join(" ")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

  if (/(cable|alambre|encauchetado|calibre)/.test(intent)) {
    return {
      eyebrow: "Cables y alambres para tu instalación",
      title: "Encuentra el cable correcto para tu proyecto",
      accent: "y compra sin perder tiempo.",
      description: "Busca por calibre, marca o referencia. Compara precios, arma tu pedido y elige la entrega antes de pagar.",
      href: "/productos?q=cable",
      cta: "Ver cables y precios",
    };
  }

  if (/(ilumin|bombill|lampar|reflector|led)/.test(intent)) {
    return {
      eyebrow: "Iluminación para hogares y proyectos",
      title: "Encuentra la iluminación correcta para tu espacio",
      accent: "con precio claro desde el inicio.",
      description: "Compara referencias, consumo y presentación. Arma tu pedido y elige la entrega antes de pagar.",
      href: "/productos?q=iluminacion",
      cta: "Ver iluminación y precios",
    };
  }

  if (/(accesorio|breaker|tablero|toma|interruptor|proteccion)/.test(intent)) {
    return {
      eyebrow: "Accesorios y protección eléctrica",
      title: "Encuentra la referencia que necesitas",
      accent: "y confirma tu pedido más rápido.",
      description: "Busca por producto, marca o referencia. Revisa el precio y elige la entrega antes de pagar.",
      href: "/productos?q=accesorio",
      cta: "Ver accesorios y precios",
    };
  }

  return {
    eyebrow: "Material eléctrico con compra asistida",
    title: "Encuentra el material eléctrico correcto",
    accent: "y compra sin perder tiempo.",
    description: "Busca por producto, calibre o referencia. Compara precios, arma tu pedido y elige la entrega antes de pagar.",
    href: "/productos",
    cta: "Buscar productos y ver precios",
  };
}

export default async function HomePage({ searchParams }: { searchParams: Promise<StorefrontSearchParams> }) {
  const heroCopy = getHeroCopy(await searchParams);
  const [categories, featuredProducts, publishedCount, inventoryProducts] = await Promise.all([
    prisma.category.findMany({
      where: { active: true },
      orderBy: { order: "asc" },
      include: { subcategories: { where: { active: true }, orderBy: { order: "asc" } } },
    }),
    prisma.product.findMany({
      where: { featured: true, status: "PUBLISHED" },
      include: {
        brand: true,
        variants: { where: { active: true } },
        images: { orderBy: { order: "asc" }, take: 1 },
      },
      orderBy: { updatedAt: "desc" },
      take: 8,
    }),
    prisma.product.count({ where: { status: "PUBLISHED" } }),
    prisma.product.findMany({
      where: { status: "PUBLISHED" },
      include: {
        brand: true,
        variants: { where: { active: true } },
        images: { orderBy: { order: "asc" }, take: 1 },
      },
      orderBy: { updatedAt: "desc" },
      take: 60,
    }),
  ]);

  const picks=await prisma.product.findMany({where:{status:"PUBLISHED",stock:{gt:0},price:{gt:0},sku:{in:["WT-BOMB-9W","WT-PAN-I12W","WT-BRK-20A"]}},orderBy:{price:"asc"}});
  const cableHref = cableCatalogHref(categories);
  const contact = await prisma.siteSetting.findFirst({where:{key:"whatsapp"}});
  const whatsappUrl = `https://wa.me/${contact?.value || "573143506623"}?text=${encodeURIComponent(
    "Hola Wired, quiero enviarles mi lista de materiales para cotizar precios y envío.",
  )}`;

  return (
    <>
      <section className="bg-paper text-graphite">
        <WiredClock />
        <WiredCampaigns phone={contact?.value||"573143506623"} price={picks.some(p=>p.sku==="WT-BOMB-9W")?formatCOP(getPublicPrice(Number(picks.find(p=>p.sku==="WT-BOMB-9W")?.price))):""} initial={heroCopy.href==="/productos?q=cable"?1:0}/>
        {picks.length>0 && <div className="border-y border-hair bg-white">
          <div className="mx-auto flex max-w-[1420px] flex-col justify-between px-5 py-3 sm:px-9 lg:flex-row lg:items-center xl:px-14">
            <div className="py-2"><h2 className="text-lg font-extrabold tracking-tight">Así preparamos tu pedido</h2><a href="#videos" className="text-sm font-bold text-copper hover:underline">▶ Ver cómo empacamos</a></div>
            {picks.map(p=><div key={p.id} className="flex flex-wrap items-center justify-between gap-2 border-t border-hair py-3 text-sm font-semibold hover:text-copper lg:border-l lg:border-t-0 lg:pl-6"><Link href={"/productos/"+p.slug} className="hover:underline">{p.name}</Link><strong className="text-base text-copper">{formatCOP(getPublicPrice(Number(p.price),p.sku))}</strong><CampaignBuy compact sku={p.sku}/></div>)}
          </div>
        </div>}
      </section>
      <StoreTrustTicker />

      {/* Selección y ofertas: datos del catálogo, sin contadores inventados */}
      {featuredProducts.length > 0 && <FeaturedProductsRail products={featuredProducts.map((product) => ({
        id: product.id, slug: product.slug, name: product.name, sku: product.sku,
        brand: product.brand.name, image: kitCover(product.sku,product.slug)||product.images[0]?.url || null,
        price: product.variants.length ? Math.min(...product.variants.map((variant) => Number(variant.price))) : Number(product.price) || 0,
        hasVariants: product.variants.length > 0, unit: product.unit,
        totalStock: getCatalogStock(product.stock, product.variants),
      }))} />}

      {/* Prueba social existente y autorizada */}
      <div className="bg-[#dff8ff] pb-16"><CustomerReviews /></div>

      {/* Categorías con imágenes procedentes del catálogo */}
      <section className="bg-[#f5f6f8] py-16 sm:py-20">
        <div className="mx-auto max-w-[1320px] px-5">
          <div className="text-center"><p className="text-xs font-bold uppercase tracking-[.14em] text-copper">Elige lo que necesitas</p><h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight sm:text-5xl">Tu proyecto empieza aquí</h2></div>
          <div className="mt-9 grid gap-4 md:grid-cols-3">
            {categories.slice(0, 3).map((category, index) => {
              const example = inventoryProducts.find((product) => product.categoryId === category.id && product.images[0]?.url);
              const backgrounds = ["bg-[#e0f7ff]", "bg-[#dff8ff]", "bg-[#e5eff3]"];
              return <Link key={category.id} href={`/categorias/${category.slug}`} className={`group overflow-hidden rounded-[28px] ${backgrounds[index % 3]}`}>
                <div className="p-6"><h3 className="font-display text-3xl font-extrabold tracking-tight">{category.name}</h3><p className="mt-2 min-h-10 text-sm text-slate-dark">{category.subcategories.slice(0, 3).map((subcategory) => subcategory.name).join(" · ") || "Explora las referencias disponibles."}</p></div>
                <div className="relative mx-3 aspect-[4/3] overflow-hidden rounded-2xl bg-white/75">
                  {example?.images[0]?.url ? <Image src={galleryUrl(kitCover(example.sku,example.slug)||example.images[0].url)} alt={example.name} fill unoptimized className="object-contain p-4" sizes="(max-width:768px) 90vw, 420px"/> : <div className="flex h-full items-center justify-center text-center text-sm text-slate-dark">Espacio para foto de {category.name}</div>}
                  <span className="absolute bottom-3 left-3 inline-flex min-h-11 items-center gap-2 rounded-full bg-white px-4 text-sm font-bold text-copper shadow">Ver productos <ArrowRight size={16}/></span>
                </div>
                <div className="h-3"/>
              </Link>;
            })}
          </div>
        </div>
      </section>

      <section id="videos" className="scroll-mt-36 bg-graphite text-white py-12 sm:py-16">
        <div className="mx-auto max-w-[1120px] px-5">
          <p className="text-xs font-bold uppercase tracking-[.14em] text-neon">Videos de bodega · Wired</p>
          <h2 className="mt-2 font-display text-4xl font-bold tracking-tight sm:text-5xl">Así preparamos tu pedido</h2>
          <div className="mt-7 flex snap-x snap-mandatory gap-4 overflow-x-auto pb-3 sm:grid sm:grid-cols-3">
            {[
              ["estante","Selección en bodega","Buscamos las referencias del pedido en la estantería."],
              ["rollos","Alistamos los rollos","Reunimos los rollos de alambre en la mesa de empaque."],
              ["envoltura","Protección para el viaje","Envolvemos los rollos con película protectora."],
            ].map(([file,title,desc],i) => <figure key={file} className="w-[78vw] shrink-0 snap-start overflow-hidden rounded-2xl bg-graphite-2 sm:w-auto">
              <video aria-label={desc} controls playsInline muted loop preload="none" width="480" height="600" className="aspect-[4/5] w-full bg-graphite" poster={`/videos/${file}.jpg`} src={`/videos/${file}.mp4`} />
              <figcaption className="flex items-center gap-3 p-4 font-display text-xl font-bold"><span className="font-mono text-xs text-neon">0{i+1}</span>{title}</figcaption>
            </figure>)}
          </div>
        </div>
      </section>

      <section className="bg-[#f4f5fa] py-16 sm:py-20">
        <div className="mx-auto max-w-[1320px] px-5">
          <div className="text-center"><p className="text-xs font-bold uppercase tracking-[.14em] text-copper">Historias de la comunidad</p><h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight sm:text-5xl">La experiencia de comprar en Wired</h2></div>
          <div className="mt-9 flex snap-x gap-4 overflow-x-auto pb-3">
            {customerReviews.filter((review) => review.publicationApproved && review.comment).slice(0, 3).map((review, index) => <article key={review.id} className="grid w-[min(82vw,400px)] shrink-0 snap-start overflow-hidden rounded-[26px] bg-white shadow-sm">
              <div className={`flex min-h-[280px] flex-col justify-between p-5 ${["bg-[#e6e9f4]", "bg-[#e6f2f4]", "bg-[#dcf6ff]"][index]}`}>
                <div><p className="text-sm font-bold text-graphite">Opinión de {review.displayName}</p><p className="mt-3 text-sm leading-relaxed text-slate-dark">“{review.comment}”</p></div>
                <div className="mt-5"><span aria-label={`${review.rating} de 5 estrellas`}><span className="text-[#ffca08]">★</span> {review.rating.toLocaleString("es-CO")} / 5</span><a href="#opiniones" className="mt-3 block text-xs font-bold underline underline-offset-4">Ver más opiniones</a></div>
              </div>

            </article>)}
          </div>
        </div>
      </section>

      {/* Productos complementarios: las recomendaciones reales se agregan desde el carrito y las fichas */}
      <section id="guias" className="mx-auto max-w-[1320px] px-5 py-16 sm:py-20">
        <div className="grid overflow-hidden rounded-[32px] bg-[#e9f1f2] lg:grid-cols-2">
          <div className="p-7 sm:p-10 lg:p-14">
            <p className="text-xs font-bold uppercase tracking-[.14em] text-copper">Compra más práctica</p>
            <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight sm:text-5xl">Completa tu proyecto en un solo pedido</h2>
            <p className="mt-4 max-w-lg leading-relaxed text-slate-dark">Agrega cables, iluminación y accesorios. En la ficha y en el carrito encontrarás complementos para elegir solo los que necesitas.</p>
            <div className="mt-7 grid grid-cols-2 gap-3 text-sm font-semibold">
              <div className="rounded-2xl bg-white p-4">Elige referencias y cantidades</div><div className="rounded-2xl bg-white p-4">Revisa el total antes de pagar</div>
              <div className="rounded-2xl bg-white p-4">Envío gratis desde $999.900</div><div className="rounded-2xl bg-white p-4">Asesoría por WhatsApp</div>
            </div>
            <Link href={cableHref} className="mt-7 inline-flex min-h-12 items-center gap-2 rounded-full bg-copper px-6 text-sm font-bold text-white hover:bg-copper-bright">Ver cables y complementos <ArrowRight size={17}/></Link>
          </div>
          <figure className="flex items-center justify-center bg-graphite">
            <video aria-label="Sellado final del paquete en la bodega de Wired" controls playsInline muted loop preload="none" width="480" height="600" className="w-full max-w-[440px]" poster="/videos/cierre.jpg" src="/videos/cierre.mp4" />
          </figure>
        </div>
      </section>

      <section className="bg-[#f5f6f8] py-14"><div className="mx-auto max-w-[1180px] px-5">{mercadoPago?<div className="rounded-2xl bg-white p-6 shadow-sm"><h2 className="text-xl font-bold">Paga con Mercado Pago</h2><p>Elige tu medio de pago al finalizar la compra y vuelve a Wired para consultar el estado de tu pedido.</p></div>:<IionPaymentMethods />}</div></section>

      <section className="bg-white py-16 sm:py-20">
        <div className="mx-auto max-w-[1320px] px-5">
          <div className="text-center"><p className="text-xs font-bold uppercase tracking-[.14em] text-copper">Consejos para tu compra</p><h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight sm:text-5xl">Encuentra la referencia correcta</h2><p className="mt-3 text-sm text-slate-dark">Empieza con la línea que necesitas y compara las opciones disponibles.</p></div>
          <div className="mt-9 grid gap-4 sm:grid-cols-3">
            {categories.slice(0, 3).map((category) => {
              const example = inventoryProducts.find((product) => product.categoryId === category.id && product.images[0]?.url);
              return <Link key={category.id} href={`/categorias/${category.slug}`} className="group overflow-hidden rounded-[24px] border border-hair bg-[#f8f8f8]">
                <div className="relative aspect-[16/10] bg-white">{example?.images[0]?.url && <Image src={galleryUrl(kitCover(example.sku,example.slug)||example.images[0].url)} alt={example.name} fill unoptimized className="object-contain p-4" sizes="(max-width:640px) 90vw, 400px"/>}</div>
                <div className="p-5"><p className="text-xs font-bold uppercase text-copper">Guía de compra</p><h3 className="mt-2 text-lg font-bold">Explora {category.name.toLowerCase()}</h3><p className="mt-2 text-sm text-slate-dark">Consulta las referencias y encuentra la opción para tu proyecto.</p><span className="mt-4 inline-flex items-center gap-1 text-sm font-bold text-copper">Ver opciones <ArrowRight size={16}/></span></div>
              </Link>;
            })}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1320px] px-5 py-16 sm:py-20">
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-[30px] bg-[#daf6ff] p-7 sm:p-10">
            <p className="text-xs font-bold uppercase tracking-[.14em] text-copper">Compra acompañada</p>
            <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">¿No sabes cuál referencia elegir?</h2>
            <p className="mt-4 leading-relaxed text-slate-dark">Cuéntanos qué estás buscando y te ayudamos a revisar el calibre, la presentación y la disponibilidad.</p>
            <a href={whatsappUrl} target="_blank" rel="noreferrer" className="mt-7 inline-flex min-h-12 items-center gap-2 rounded-full bg-copper px-6 font-bold text-white hover:bg-copper-bright"><MessageCircle size={19}/> Hablar con un asesor</a>
          </div>
          <figure className="overflow-hidden rounded-[30px] bg-[#f2f8fb]">
            <video controls playsInline muted loop preload="none" width="480" height="600" aria-label="Empaque de varios rollos de alambre en la bodega" className="mx-auto w-full max-w-[420px]" poster="/videos/bolsa.jpg" src="/videos/bolsa.mp4" />
            <figcaption className="p-4 text-center font-bold">Así empacamos los rollos de tu pedido</figcaption>
          </figure>
        </div>
      </section>

      <section id="preguntas" className="mx-auto max-w-[900px] scroll-mt-32 px-5 pb-20">
        <div className="text-center"><p className="text-xs font-bold uppercase tracking-[.14em] text-copper">Antes de comprar</p><h2 className="mt-2 font-display text-3xl font-extrabold sm:text-4xl">Preguntas frecuentes</h2></div>
        <div className="mt-7 space-y-3">
          {[
            ["¿El precio que veo es el precio final?", "Es el precio publicado del producto o la variante. El costo de entrega y cualquier condición por volumen se confirma antes del pago."],
            ["¿Cómo sé si hay disponibilidad?", "Cada ficha muestra el estado registrado en el catálogo. Puedes pagar directamente los productos con precio definido y entrega calculada."],
            ["¿Puedo comprar varias referencias en un solo pedido?", "Sí. Agrega cada producto al carrito, ajusta cantidades y envía todo junto desde el checkout."],
            ["¿Qué hago si no conozco la referencia exacta?", "Busca por calibre, marca, categoría o descripción. Si aún tienes dudas, solicita asesoría por WhatsApp antes de agregar."],
          ].map(([question, answer]) => <details key={question} className="group rounded-2xl border border-hair bg-white p-5 shadow-sm"><summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-bold">{question}<span className="text-xl text-copper transition-transform group-open:rotate-45">+</span></summary><p className="mt-3 pr-8 text-sm leading-relaxed text-muted">{answer}</p></details>)}
        </div>
      </section>
    </>
  );
}
