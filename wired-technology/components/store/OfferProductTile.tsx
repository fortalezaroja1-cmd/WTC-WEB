import Image from "next/image";
import Link from "next/link";
import { Package } from "lucide-react";
import { formatCOP, getDiscountPricing } from "@/lib/utils";
import { StoreRating } from "@/components/store/StoreRating";

interface Props {
  slug: string;
  name: string;
  brand: string;
  image: string | null;
  price: number;
  totalStock: number;
  showInventory?: boolean;
}

export function OfferProductTile({ slug, name, brand, image, price, totalStock, showInventory = false }: Props) {
  const offer = getDiscountPricing(price);

  return (
    <Link href={`/productos/${slug}`} className="group min-w-0">
      <div className="relative aspect-square overflow-hidden bg-[#F7F7F7]">
        {image ? (
          <Image src={image} alt={name} fill className="object-contain p-2 transition-transform duration-300 group-hover:scale-[1.035]" sizes="(max-width:640px) 45vw, (max-width:1024px) 30vw, 220px" />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center bg-[#F8F5F0]"><Package size={70} strokeWidth={0.8} className="text-copper/60" /></div>
        )}
        <span className="absolute right-1.5 top-1.5 max-w-[62%] truncate rounded-sm bg-graphite/90 px-1.5 py-1 font-mono text-[8px] font-semibold uppercase text-white">{brand}</span>
        {showInventory && totalStock > 0 && totalStock <= 10 && (
          <span className="absolute bottom-2 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-graphite/75 px-2.5 py-1 text-[10px] font-bold uppercase text-white shadow-sm">Solo hay {totalStock}</span>
        )}
      </div>

      <h3 className="mt-2 line-clamp-2 min-h-9 text-xs font-semibold leading-snug text-ink sm:text-sm">{name}</h3>
      <div className="mt-1 flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
        <span className="font-display text-lg font-extrabold tracking-tight text-[#F05A00] sm:text-xl">{formatCOP(offer.current)}</span>
        <span className="text-[10px] text-muted line-through">{formatCOP(offer.original)}</span>
      </div>
      <div className="mt-1 text-[10px] font-bold text-green">Ahorras {formatCOP(offer.savings)}</div>
      <div className="mt-1.5"><StoreRating compact /></div>
    </Link>
  );
}
