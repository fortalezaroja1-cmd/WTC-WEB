import { Star } from "lucide-react";
import { storeReviewAverage, storeReviewCount } from "@/lib/customer-reviews";

export function StoreRating({ compact = false }: { compact?: boolean }) {
  if (!storeReviewCount) return null;

  const roundedRating = Math.round(storeReviewAverage * 10) / 10;
  const ratingLabel = roundedRating.toLocaleString("es-CO", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });

  return (
    <div className={`flex min-w-0 items-center ${compact ? "gap-1" : "gap-1.5"}`} aria-label={`${ratingLabel} de 5 según ${storeReviewCount} opiniones verificadas de la tienda`}>
      <span className="flex shrink-0 items-center gap-px text-[#f6bf00]" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            size={compact ? 13 : 14}
            strokeWidth={1.8}
            className={star <= Math.floor(roundedRating) ? "fill-[#ffca08]" : star - roundedRating <= 0.5 ? "fill-[#ffca08]/45" : "fill-transparent"}
          />
        ))}
      </span>
      <span className={`${compact ? "text-[11px]" : "text-xs"} truncate font-medium text-slate-dark`}>
        {ratingLabel} tienda · {storeReviewCount} opiniones
      </span>
    </div>
  );
}
