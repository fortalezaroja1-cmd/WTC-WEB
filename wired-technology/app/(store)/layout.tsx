import {kitCover} from "@/lib/combos";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { OutsideCheckout, CartProvider, type CartRecommendation } from "@/components/store/CartProvider";
import { StoreHeader } from "@/components/store/Header";
import { MessageCircle } from "lucide-react";
import WiredAssistant from "@/components/WiredAssistant";
import { MetaPixelConsent, CookiePreferencesButton } from "@/components/store/MetaPixelConsent";
import { PromotionPopup, type EntryPromotion } from "@/components/store/PromotionPopup";
import { getCatalogStock, getVariantStock, isImported, quoteOnly, rangePrice } from "@/lib/utils";

export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  const [categories, settings, recommendationProducts] = await Promise.all([
    prisma.category.findMany({
      where: { active: true },
      orderBy: { order: "asc" },
      include: { subcategories: { where: { active: true }, orderBy: { order: "asc" } } },
    }),
    prisma.siteSetting.findMany(),
    prisma.product.findMany({
      where: { status: "PUBLISHED" },
      orderBy: [{ featured: "desc" }, { name: "asc" }],
      select: {
        id: true,
        categoryId: true,
        name: true,
        description: true,
        sku: true,
        unit: true,
        slug: true,
        price: true,
        promoPrice: true,
        stock: true,
        featured: true,
        images: { orderBy: { order: "asc" }, take: 1, select: { url: true } },
        variants: {
          where: { active: true },
          orderBy: { order: "asc" },
          select: { id: true, name: true, sku: true, price: true, promoPrice: true, stock: true, image: true },
        },
      },
    }),
  ]);

  const cfg: Record<string, string> = {};
  settings.forEach((s) => (cfg[s.key] = s.value));

  const catalogItems: CartRecommendation[] = recommendationProducts.map(product => {
    const hasVariants = product.variants.length > 0;
    // El precio publicado ya tiene el 30 % aplicado. Todas las superficies de
    // compra deben usar el mismo valor para evitar discrepancias en el carrito.
    const prices = hasVariants
      ? product.variants.map(variant => Number(variant.price))
      : [Number(product.price ?? 0)];
    const stock = Math.max(0, getCatalogStock(product.stock, product.variants));

    return {
      id: product.id,
      categoryId: product.categoryId,
      name: product.name,
      sku: product.sku,unit:product.unit,
      slug: product.slug,
      price: Math.min(...prices),
      image: kitCover(product.sku,product.slug) ?? product.images[0]?.url ?? null,
      hasVariants,
      stock,
      featured: product.featured,
      variants: product.variants.map(variant => ({
        id: variant.id,
        name: variant.name,
        sku: variant.sku,
        price: Number(variant.price),
        stock: Math.max(0, getVariantStock(product.stock, variant)),
        image: variant.image,
      })),
    };
  });

  const whatsapp = cfg.whatsapp || "573143506623";
  const waUrl = `https://wa.me/${whatsapp}?text=${encodeURIComponent("Hola Wired Technology, tengo una consulta")}`;

  const now = Date.now();
  const startsAt = cfg.promotionStartsAt ? Date.parse(cfg.promotionStartsAt) : Number.NaN;
  const endsAt = cfg.promotionEndsAt ? Date.parse(cfg.promotionEndsAt) : Number.NaN;
  const promotionIsCurrent =
    cfg.promotionEnabled === "true" &&
    (!Number.isFinite(startsAt) || startsAt <= now) &&
    (!Number.isFinite(endsAt) || endsAt >= now);
  const promotionProduct = promotionIsCurrent
    ? recommendationProducts.find(product => product.id === cfg.promotionProductId)
    : undefined;
  let entryPromotion: EntryPromotion | null = null;
  if (promotionProduct) {
    const hasVariants = promotionProduct.variants.length > 0;
    const selectedVariant = hasVariants
      ? promotionProduct.variants.reduce((best, variant) =>
          Number(variant.promoPrice ?? variant.price) < Number(best.promoPrice ?? best.price) ? variant : best
        )
      : null;
    const price = selectedVariant
      ? Number(selectedVariant.promoPrice ?? selectedVariant.price)
      : Number(promotionProduct.promoPrice ?? promotionProduct.price ?? 0);
    const originalPrice = selectedVariant
      ? Number(selectedVariant.price)
      : Number(promotionProduct.price ?? 0);
    const stock = Math.max(0, getCatalogStock(promotionProduct.stock, promotionProduct.variants));
    if (price > 0 && stock > 0) {
      entryPromotion = {
        id: promotionProduct.id,
        name: promotionProduct.name,
        sku: promotionProduct.sku,
        slug: promotionProduct.slug,
        description: promotionProduct.description,
        price,
        originalPrice: originalPrice > price ? originalPrice : null,
        image: promotionProduct.images[0]?.url ?? null,
        hasVariants,
      };
    }
  }

  return (
    <CartProvider whatsapp={whatsapp} recommendations={catalogItems.filter(p=>!quoteOnly(p.sku))} quotes={catalogItems.filter(p=>quoteOnly(p.sku))}>
      <MetaPixelConsent />
      <OutsideCheckout>
      {entryPromotion && (
        <PromotionPopup
          promotion={entryPromotion}
          title={cfg.promotionTitle || "Promoción destacada"}
          message={cfg.promotionMessage || "Conoce este producto seleccionado y agrégalo a tu pedido."}
        />
      )}
      </OutsideCheckout>
      <div className="min-h-screen flex flex-col">
        <OutsideCheckout fallback={<header className="w-full bg-graphite border-b-2 border-neon text-white py-4 px-[max(1rem,calc(50%_-_496px))]"><Link href="/" className="font-display text-3xl font-extrabold tracking-tight">WIRED<span className="text-neon">·TECHNOLOGY</span></Link></header>}>
        <StoreHeader categories={categories} storeName={cfg.storeName || "Wired Technology"} tagline={cfg.tagline || ""} whatsapp={whatsapp} />
        </OutsideCheckout>

        <main className="flex-1">{children}</main>

        <OutsideCheckout fallback={
          <footer className="flex flex-wrap justify-center gap-4 border-t border-hair px-4 py-6 text-xs text-muted">
            <Link href="/politicas-comerciales">Políticas comerciales</Link>
            <Link href="/privacidad">Privacidad</Link>
            <CookiePreferencesButton />
          </footer>
        }>
        <footer className="bg-[#f3f4f7] px-4 pb-4 pt-10 sm:px-6">
          <div className="mx-auto max-w-[1320px] rounded-[30px] bg-graphite p-6 text-white sm:p-10">
            <div className="flex flex-wrap items-center justify-between gap-4"><Link href="/" className="font-display text-3xl font-extrabold tracking-tight sm:text-5xl">wired<span className="text-neon">.</span></Link><span className="text-sm font-semibold text-slate-300">Material eléctrico para tus proyectos</span></div>
            <div className="mt-8 grid overflow-hidden rounded-[24px] bg-graphite-2 md:grid-cols-2">
              <Link href="/#videos" className="flex min-h-[200px] items-end bg-graphite bg-[linear-gradient(0deg,rgba(0,0,0,.84),transparent_70%),url(/videos/rollos.jpg)] bg-cover bg-center p-7 font-display text-2xl font-bold text-white">Ver cómo preparamos tu pedido →</Link>
              <div className="flex flex-col items-start justify-center p-7 sm:p-10"><h2 className="font-display text-3xl font-extrabold tracking-tight">¿Necesitas ayuda con tu compra?</h2><p className="mt-3 max-w-md text-sm leading-relaxed text-slate-300">Envíanos tu lista o pregúntanos por una referencia. Estamos para ayudarte a armar tu pedido.</p><a href={waUrl} target="_blank" rel="noreferrer" className="mt-5 inline-flex min-h-12 items-center gap-2 rounded-full bg-copper px-6 text-sm font-bold text-white"><MessageCircle size={17}/> Hablar por WhatsApp</a></div>
            </div>
          <div className="grid grid-cols-1 gap-8 py-10 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <div className="font-display font-bold text-white text-lg">WIRED·TECHNOLOGY</div>
              <p className="text-sm mt-2 max-w-[280px]">{cfg.tagline}. {cfg.city}.</p>
            </div>
            <div>
              <div className="text-xs font-bold tracking-wide uppercase text-white mb-3">Categorías</div>
              {categories.map((c) => (
                <Link key={c.id} href={`/categorias/${c.slug}`} className="block text-sm mb-2 hover:text-neon transition-colors">
                  {c.name}
                </Link>
              ))}
            </div>
            <div>
              <div className="text-xs font-bold tracking-wide uppercase text-white mb-3">Compra segura</div>
              <Link href="/politicas-comerciales" className="block text-sm mb-2 hover:text-neon transition-colors">Envíos, garantías y devoluciones</Link>
              <Link href="/privacidad" className="block text-sm mb-2 hover:text-neon transition-colors">Política de privacidad</Link>
            </div>
            <div>
              <div className="text-xs font-bold tracking-wide uppercase text-white mb-3">Contacto</div>
              <a href={waUrl} target="_blank" rel="noreferrer"
                className="inline-flex items-center gap-2 bg-green text-white text-sm font-semibold px-4 py-2 rounded-lg hover:opacity-90 transition-opacity">
                <MessageCircle size={16} /> WhatsApp de ventas
              </a>
            </div>
          </div>
          <div className="border-t border-slate-dark/20 text-center py-4 text-xs text-slate-300">
            © {new Date().getFullYear()} WIRED TECHNOLOGY <span className="mx-2">·</span> <CookiePreferencesButton />
          </div>
          </div>
        </footer>

        <WiredAssistant phone={whatsapp} audience="customer" />
        </OutsideCheckout>
      </div>
    </CartProvider>
  );
}
