import {QuoteAdd} from "./RollCart";
import { brandLight } from "@/lib/brand-light";
import { galleryUrl } from "@/lib/gallery-url";
import Link from "next/link";
import Image from "next/image";
import { Package, ShoppingCart } from "lucide-react";
import { MIN_PRODUCTS, formatCOP, getDiscountPricing, hasMarketplaceOffer, isInventoryTracked, isImported, quoteOnly, rangePrice } from "@/lib/utils";
import { StoreRating } from "@/components/store/StoreRating";

interface Props {
  slug: string;
  name: string;
  sku: string;
  brand: string;
  image: string | null;
  price: number;
  hasVariants: boolean;
  unit: string;
  totalStock: number;
}

export function ProductCard({ slug, name, sku, brand, image, price, hasVariants, unit, totalStock }: Props) {
  const offer = getDiscountPricing(price,sku);
  const showOffer = hasMarketplaceOffer(sku);
  const inventoryTracked = isInventoryTracked(sku);
  const lowStock = totalStock > 0 && totalStock <= 10;

  return (
    <div className="flex h-full flex-col gap-2"><Link style={brandLight(brand)}
      href={`/productos/${slug}`}
      className="group flex flex-1 flex-col overflow-hidden rounded-[24px] border border-hair bg-white p-2 shadow-sm transition-all hover:-translate-y-0.5 hover:border-copper/40 hover:shadow-lg"
    >
      <div className="relative aspect-square overflow-hidden rounded-[18px] bg-[#f6f9fc]">
        {image ? (
          <Image
            src={galleryUrl(image)}
            alt={name}
            fill
            unoptimized
            className={isImported(sku)?"object-contain":"object-contain p-2"}
            sizes="(max-width:640px) 100vw, (max-width:1280px) 50vw, 25vw"
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center bg-[#f5f9fb]">
            <Package size={88} strokeWidth={0.8} className="text-copper/60" />
          </div>
        )}
        {showOffer && <span className="absolute left-2 top-2 rounded-full bg-copper px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wide text-white shadow-sm">
          Oferta -{offer.discountPercent}%
        </span>}
        <span className="absolute right-2 top-2 max-w-[52%] truncate rounded-sm border border-hair bg-white/95 px-2 py-1 font-mono text-[9px] font-semibold uppercase text-slate-dark shadow-sm">
          {brand}
        </span>

      </div>

      <div className="flex flex-1 flex-col p-3.5 sm:p-4">
        <div className="mb-1.5 truncate text-[11px] font-medium text-muted">Ref. {sku}</div>
        <h2 className="line-clamp-2 min-h-[42px] font-display text-base font-bold leading-snug text-ink sm:text-lg">{name}</h2>

        <div className="mt-3 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
          {showOffer && <span className="text-xs text-muted line-through decoration-alert/70">{formatCOP(offer.original)}</span>}
          <span className="font-display text-xl font-extrabold tracking-tight text-[#006584] sm:text-[22px]">{offer.current?(rangePrice(sku)?"Desde ":"")+formatCOP(offer.current):"Consultar precio"}</span>
        </div>
        <div className="mt-0.5 text-[11px] font-medium text-muted">{hasVariants ? "Precio desde" : `Por ${unit}`} · IVA incluido</div>
        {showOffer && <div className="mt-1 text-xs font-bold text-green">Te ahorras {formatCOP(offer.savings)}</div>}
          {offer.current>0 && offer.current<MIN_PRODUCTS && <p className="mt-1 text-xs font-semibold text-copper">Combina productos · Mínimo {formatCOP(MIN_PRODUCTS)} por pedido</p>}
          {isImported(sku) && !showOffer && <p className="mt-1 text-xs font-bold text-green">Te ahorras $0</p>}

        <div className="mt-3 border-t border-hair pt-3">
          {!inventoryTracked ? (
            <div className="text-[11px] font-bold uppercase tracking-wide text-green">Disponibilidad por confirmar</div>
          ) : totalStock <= 0 ? (
            <div className="text-[11px] font-bold uppercase tracking-wide text-alert">Agotado</div>
          ) : lowStock ? (
            <div className="text-[11px] font-bold uppercase tracking-wide text-[#006584]">Solo hay {totalStock} disponibles</div>
          ) : (
            <div className="text-[11px] font-bold uppercase tracking-wide text-green">Disponible</div>
          )}
          <div className="mt-2"><StoreRating compact /></div>
        </div>

        <div className="mt-auto flex items-center justify-between gap-3 pt-4">
          <span className="max-w-[68%] truncate rounded-sm bg-[#EEF2F7] px-2 py-1 font-mono text-[9px] font-semibold uppercase text-slate-dark">Marca: {brand}</span>
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-ink bg-white text-ink transition-colors group-hover:border-copper group-hover:bg-copper group-hover:text-white">
            <ShoppingCart size={18} aria-hidden="true" />
          </span>
        </div>
      </div>
    </Link>
    {quoteOnly(sku)&&<QuoteAdd sku={sku}/>}
    </div>
  );
}

