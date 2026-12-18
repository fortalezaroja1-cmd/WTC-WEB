import Image from "next/image";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { FeaturedProductsRail } from "@/components/store/FeaturedProductsRail";
import { CustomerReviews } from "@/components/store/CustomerReviews";
import { IionPaymentMethods } from "@/components/store/IionPaymentMethods";
import { StoreTrustTicker } from "@/components/store/StoreTrustTicker";
import { customerReviews } from "@/lib/customer-reviews";
import { cableCatalogHref } from "@/lib/storefront-navigation";
import { getCatalogStock } from "@/lib/utils";
import {
  ArrowRight,
  MessageCircle,
  Truck,
  Zap,
  PackageOpen,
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
      description: "Busca por calibre, marca o referencia. Compara precios con IVA incluido, arma tu pedido y confirma inventario y entrega antes de pagar.",
      href: "/productos?q=cable",
      cta: "Ver cables y precios",
    };
  }

  if (/(ilumin|bombill|lampar|reflector|led)/.test(intent)) {
    return {
      eyebrow: "Iluminación para hogares y proyectos",
      title: "Encuentra la iluminación correcta para tu espacio",
      accent: "con precio claro desde el inicio.",
      description: "Compara referencias, consumo y presentación. Arma tu pedido con IVA incluido y confirma inventario y entrega antes de pagar.",
      href: "/productos?q=iluminacion",
      cta: "Ver iluminación y precios",
    };
  }

  if (/(accesorio|breaker|tablero|toma|interruptor|proteccion)/.test(intent)) {
    return {
      eyebrow: "Accesorios y protección eléctrica",
      title: "Encuentra la referencia que necesitas",
      accent: "y confirma tu pedido más rápido.",
      description: "Busca por producto, marca o referencia. Revisa el precio con IVA incluido y confirma inventario y entrega antes de pagar.",
      href: "/productos?q=accesorio",
      cta: "Ver accesorios y precios",
    };
  }

  return {
    eyebrow: "Material eléctrico con compra asistida",
    title: "Encuentra el material eléctrico correcto",
    accent: "y compra sin perder tiempo.",
    description: "Busca por producto, calibre o referencia. Compara precios con IVA incluido, arma tu pedido y confirma inventario y entrega antes de pagar.",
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

  const roll = featuredProducts.find(p => p.id === "p-wt-c9h-al-100" && p.variants.some(v => v.stock > 0) && p.variants.every(v => Math.round(Number(v.price) * 1.19) === 160000));
  const cableHref = cableCatalogHref(categories);
  const whatsappUrl = `https://wa.me/573143506623?text=${encodeURIComponent(
    "Hola Wired Technology, necesito ayuda para elegir una referencia y cotizar mi pedido.",
  )}`;

  return (
    <>
      {roll && (heroCopy.href === "/productos" || heroCopy.href === "/productos?q=cable") ? (
        <section className="bg-[#faf4ed] text-[#191c20]">
          <div className="mx-auto grid max-w-[1240px] items-center gap-4 px-5 py-7 md:grid-cols-2 md:gap-10 md:py-12">
            <div>
              <p className="text-sm font-bold uppercase tracking-widest text-copper">Calibre 12 · 9 hilos en aleación</p>
              <h1 className="mt-3 font-display text-4xl font-extrabold leading-tight tracking-tight sm:text-6xl">100 metros.<br />Envío incluido.</h1>
              <p className="mt-4 text-4xl font-extrabold text-copper sm:text-5xl">$160.000 <span className="text-base text-graphite">por rollo</span></p>
              <p className="mt-2 text-base">El metro te sale a $1.600. Elige blanco, negro, verde o rojo.</p>
              <Link href={`/productos/${roll.slug}`} className="mt-5 inline-flex min-h-12 items-center justify-center gap-3 rounded-full bg-copper px-7 font-bold text-white">Elegir mi color <ArrowRight size={18}/></Link>
              <p className="mt-3 text-xs">IVA incluido. Otros productos pueden generar flete.</p>
            </div>
            <figure className="relative">
              <Image src="/hero/rollo-9-hilos-verde.png" width={960} height={960} priority alt="Ilustración del rollo verde de 9 hilos" className="mx-auto w-full max-w-[480px] mix-blend-multiply" />
              <figcaption className="text-center text-xs text-muted">Imagen ilustrativa · Sin certificación RETIE</figcaption>
            </figure>
          </div>
        </section>
      ) : (
      <section className="overflow-hidden bg-[#f8e9dc]">
        <div className="mx-auto grid max-w-[1440px] items-center gap-8 px-5 py-10 sm:py-14 lg:min-h-[600px] lg:grid-cols-2 lg:gap-12">
          <div className="mx-auto w-full max-w-[650px] lg:pl-8">
            <span className="inline-flex rounded-full bg-white/80 px-4 py-2 text-xs font-bold uppercase tracking-wide text-copper">{heroCopy.eyebrow}</span>
            <h1 className="mt-5 font-display text-[42px] font-extrabold leading-[1.02] tracking-[-0.045em] sm:text-6xl xl:text-7xl">{heroCopy.title} <span className="text-copper">{heroCopy.accent}</span></h1>
            <p className="mt-5 max-w-[560px] text-base leading-relaxed text-slate-dark sm:text-lg">{heroCopy.description}</p>
            <Link href={heroCopy.href} className="mt-7 inline-flex min-h-14 w-full items-center justify-center gap-2 rounded-full bg-copper px-8 py-3 text-base font-bold text-white shadow-sm hover:bg-copper-bright sm:w-auto">{heroCopy.cta} <ArrowRight size={19}/></Link>
            <p className="mt-3 text-sm text-slate-dark">Precios en COP · IVA incluido · Envío confirmado antes de pagar</p>
          </div>
          <div className="relative mx-auto w-full max-w-[650px]">
            <div className="relative aspect-[4/3] overflow-hidden rounded-[30px] bg-white shadow-xl sm:rounded-[40px]">
              <Image src="/hero/electricista-instalando-cable.webp" alt="Electricista instalando cable en un tablero residencial" fill priority unoptimized className="object-cover" sizes="(max-width:1024px) 100vw, 650px" />
            </div>
            <div className="absolute bottom-4 left-4 rounded-2xl bg-white/95 px-4 py-3 shadow-lg"><p className="text-xs font-semibold text-muted">Nuestro catálogo</p><p className="font-display text-lg font-bold">{publishedCount} referencias para tu proyecto</p></div>
          </div>
        </div>
      </section>

      )}
      <StoreTrustTicker />

      {/* Selección y ofertas: datos del catálogo, sin contadores inventados */}
      {featuredProducts.length > 0 && <FeaturedProductsRail products={featuredProducts.map((product) => ({
        id: product.id, slug: product.slug, name: product.name, sku: product.sku,
        brand: product.brand.name, image: product.images[0]?.url || null,
        price: product.variants.length ? Math.min(...product.variants.map((variant) => Number(variant.price))) : Number(product.price) || 0,
        hasVariants: product.variants.length > 0, unit: product.unit,
        totalStock: getCatalogStock(product.stock, product.variants),
      }))} />}

      {/* Prueba social existente y autorizada */}
      <div className="bg-[#fff3c9] pb-16"><CustomerReviews /></div>

      {/* Categorías con imágenes procedentes del catálogo */}
      <section className="bg-[#f5f6f8] py-16 sm:py-20">
        <div className="mx-auto max-w-[1320px] px-5">
          <div className="text-center"><p className="text-xs font-bold uppercase tracking-[.14em] text-copper">Elige lo que necesitas</p><h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight sm:text-5xl">Tu proyecto empieza aquí</h2></div>
          <div className="mt-9 grid gap-4 md:grid-cols-3">
            {categories.slice(0, 3).map((category, index) => {
              const example = inventoryProducts.find((product) => product.categoryId === category.id && product.images[0]?.url);
              const backgrounds = ["bg-[#ffedda]", "bg-[#fff3c9]", "bg-[#e5eff3]"];
              return <Link key={category.id} href={`/categorias/${category.slug}`} className={`group overflow-hidden rounded-[28px] ${backgrounds[index % 3]}`}>
                <div className="p-6"><h3 className="font-display text-3xl font-extrabold tracking-tight">{category.name}</h3><p className="mt-2 min-h-10 text-sm text-slate-dark">{category.subcategories.slice(0, 3).map((subcategory) => subcategory.name).join(" · ") || "Explora las referencias disponibles."}</p></div>
                <div className="relative mx-3 aspect-[4/3] overflow-hidden rounded-2xl bg-white/75">
                  {example?.images[0]?.url ? <Image src={example.images[0].url} alt={example.name} fill unoptimized className="object-contain p-4 transition-transform duration-300 group-hover:scale-105" sizes="(max-width:768px) 90vw, 420px"/> : <div className="flex h-full items-center justify-center text-center text-sm text-slate-dark">Espacio para foto de {category.name}</div>}
                  <span className="absolute bottom-3 left-3 inline-flex min-h-11 items-center gap-2 rounded-full bg-white px-4 text-sm font-bold text-copper shadow">Ver productos <ArrowRight size={16}/></span>
                </div>
                <div className="h-3"/>
              </Link>;
            })}
          </div>
        </div>
      </section>

      {/* Lugares para contenido propio: se identifican claramente como pendientes */}
      <section className="bg-[#fff3c9] py-16 sm:py-20">
        <div className="mx-auto max-w-[1320px] px-5">
          <div className="text-center"><p className="text-xs font-bold uppercase tracking-[.14em] text-copper">Conoce Wired de cerca</p><h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight sm:text-5xl">Así preparamos tus pedidos</h2><p className="mx-auto mt-3 max-w-xl text-sm text-slate-dark">Aquí compartiremos imágenes y videos reales de nuestros productos, pedidos y entregas.</p></div>
          <div className="mt-9 grid gap-4 sm:grid-cols-3">
            {[
              {title:"El producto de cerca", text:"Espacio para una foto clara del cable, calibre y empaque.", icon:Zap},
              {title:"Tu pedido preparado", text:"Espacio para un video corto mostrando el empaque antes del envío.", icon:PackageOpen},
              {title:"La entrega", text:"Espacio para una foto o video de un cliente recibiendo su pedido, con su autorización.", icon:Truck},
            ].map(({title,text,icon:Icon}) => <article key={title} className="rounded-[26px] bg-white p-3 shadow-sm">
              <div className="flex aspect-[4/3] flex-col items-center justify-center rounded-2xl border-2 border-dashed border-copper/30 bg-[#faf6f1] px-5 text-center"><Icon size={38} className="text-copper/70"/><span className="mt-3 rounded-full bg-white px-3 py-1 text-xs font-bold text-copper">Imagen o video por agregar</span><p className="mt-3 text-sm leading-relaxed text-slate-dark">{text}</p></div>
              <h3 className="px-2 pb-2 pt-4 font-display text-lg font-bold">{title}</h3>
            </article>)}
          </div>
        </div>
      </section>

      <section className="bg-[#f4f5fa] py-16 sm:py-20">
        <div className="mx-auto max-w-[1320px] px-5">
          <div className="text-center"><p className="text-xs font-bold uppercase tracking-[.14em] text-copper">Historias de la comunidad</p><h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight sm:text-5xl">La experiencia de comprar en Wired</h2></div>
          <div className="mt-9 flex snap-x gap-4 overflow-x-auto pb-3">
            {customerReviews.filter((review) => review.publicationApproved && review.comment).slice(0, 3).map((review, index) => <article key={review.id} className="grid w-[min(88vw,570px)] shrink-0 snap-start grid-cols-2 overflow-hidden rounded-[26px] bg-white shadow-sm">
              <div className={`flex min-h-[280px] flex-col justify-between p-5 ${["bg-[#e6e9f4]", "bg-[#e6f2f4]", "bg-[#ffefdd]"][index]}`}>
                <div><p className="text-sm font-bold text-graphite">Opinión de {review.displayName}</p><p className="mt-3 text-sm leading-relaxed text-slate-dark">“{review.comment}”</p></div>
                <div className="mt-5"><span className="text-copper" aria-label={`${review.rating} de 5 estrellas`}>★ {review.rating.toLocaleString("es-CO")} / 5</span><a href="#opiniones" className="mt-3 block text-xs font-bold underline underline-offset-4">Ver más opiniones</a></div>
              </div>
              <div className="flex min-h-[280px] flex-col items-center justify-center border-2 border-dashed border-copper/25 bg-[#faf7f2] p-4 text-center"><MessageCircle size={30} className="text-copper/70"/><p className="mt-3 rounded-full bg-white px-3 py-1 text-xs font-bold text-copper">Video por agregar</p><p className="mt-3 text-xs leading-relaxed text-slate-dark">Espacio para un video real de un cliente o de su pedido, con autorización.</p></div>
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
              <div className="rounded-2xl bg-white p-4">Envío confirmado según destino</div><div className="rounded-2xl bg-white p-4">Asesoría por WhatsApp</div>
            </div>
            <Link href={cableHref} className="mt-7 inline-flex min-h-12 items-center gap-2 rounded-full bg-copper px-6 text-sm font-bold text-white hover:bg-copper-bright">Ver cables y complementos <ArrowRight size={17}/></Link>
          </div>
          <div className="relative min-h-[300px] bg-white"><Image src="/hero/electricista-instalando-cable.webp" alt="Material eléctrico en una instalación" fill unoptimized className="object-cover" sizes="(max-width:1024px) 100vw, 650px"/></div>
        </div>
      </section>

      <section className="bg-[#f5f6f8] py-14"><div className="mx-auto max-w-[1180px] px-5"><IionPaymentMethods /></div></section>

      <section className="bg-white py-16 sm:py-20">
        <div className="mx-auto max-w-[1320px] px-5">
          <div className="text-center"><p className="text-xs font-bold uppercase tracking-[.14em] text-copper">Consejos para tu compra</p><h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight sm:text-5xl">Encuentra la referencia correcta</h2><p className="mt-3 text-sm text-slate-dark">Empieza con la línea que necesitas y compara las opciones disponibles.</p></div>
          <div className="mt-9 grid gap-4 sm:grid-cols-3">
            {categories.slice(0, 3).map((category) => {
              const example = inventoryProducts.find((product) => product.categoryId === category.id && product.images[0]?.url);
              return <Link key={category.id} href={`/categorias/${category.slug}`} className="group overflow-hidden rounded-[24px] border border-hair bg-[#f8f8f8]">
                <div className="relative aspect-[16/10] bg-white">{example?.images[0]?.url && <Image src={example.images[0].url} alt={example.name} fill unoptimized className="object-contain p-4" sizes="(max-width:640px) 90vw, 400px"/>}</div>
                <div className="p-5"><p className="text-xs font-bold uppercase text-copper">Guía de compra</p><h3 className="mt-2 text-lg font-bold">Explora {category.name.toLowerCase()}</h3><p className="mt-2 text-sm text-slate-dark">Consulta las referencias y encuentra la opción para tu proyecto.</p><span className="mt-4 inline-flex items-center gap-1 text-sm font-bold text-copper">Ver opciones <ArrowRight size={16}/></span></div>
              </Link>;
            })}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1320px] px-5 py-16 sm:py-20">
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-[30px] bg-[#fce9de] p-7 sm:p-10">
            <p className="text-xs font-bold uppercase tracking-[.14em] text-copper">Compra acompañada</p>
            <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">¿No sabes cuál referencia elegir?</h2>
            <p className="mt-4 leading-relaxed text-slate-dark">Cuéntanos qué estás buscando y te ayudamos a revisar el calibre, la presentación y la disponibilidad.</p>
            <a href={whatsappUrl} target="_blank" rel="noreferrer" className="mt-7 inline-flex min-h-12 items-center gap-2 rounded-full bg-copper px-6 font-bold text-white hover:bg-copper-bright"><MessageCircle size={19}/> Hablar con un asesor</a>
          </div>
          <div className="flex min-h-[260px] flex-col items-center justify-center rounded-[30px] border-2 border-dashed border-copper/30 bg-[#faf6f1] p-8 text-center">
            <MessageCircle size={38} className="text-copper/70"/><p className="mt-4 rounded-full bg-white px-4 py-2 text-xs font-bold text-copper">Video por agregar</p><p className="mt-3 max-w-sm text-sm leading-relaxed text-slate-dark">Video del equipo de Wired presentándose y mostrando cómo asesora a los clientes.</p>
          </div>
        </div>
      </section>

      <section id="preguntas" className="mx-auto max-w-[900px] scroll-mt-32 px-5 pb-20">
        <div className="text-center"><p className="text-xs font-bold uppercase tracking-[.14em] text-copper">Antes de comprar</p><h2 className="mt-2 font-display text-3xl font-extrabold sm:text-4xl">Preguntas frecuentes</h2></div>
        <div className="mt-7 space-y-3">
          {[
            ["¿El precio que veo es el precio final?", "Es el precio publicado del producto o la variante. El costo de entrega y cualquier condición por volumen se confirma antes del pago."],
            ["¿Cómo sé si hay disponibilidad?", "Cada ficha muestra el estado registrado en el catálogo. Un asesor vuelve a confirmar inventario y presentación cuando envías el pedido."],
            ["¿Puedo comprar varias referencias en un solo pedido?", "Sí. Agrega cada producto al carrito, ajusta cantidades y envía todo junto desde el checkout."],
            ["¿Qué hago si no conozco la referencia exacta?", "Busca por calibre, marca, categoría o descripción. Si aún tienes dudas, solicita asesoría por WhatsApp antes de agregar."],
          ].map(([question, answer]) => <details key={question} className="group rounded-2xl border border-hair bg-white p-5 shadow-sm"><summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-bold">{question}<span className="text-xl text-copper transition-transform group-open:rotate-45">+</span></summary><p className="mt-3 pr-8 text-sm leading-relaxed text-muted">{answer}</p></details>)}
        </div>
      </section>
    </>
  );
}
