"use client";

import { cardDiscount, formatNumber } from "@/shared/lib";
import { type PricedCard, useCardPrices } from "@/shared/lib/client";

const chipClass =
  "type-label tone-sale rounded-soft pointer-events-none absolute top-0 inset-e-0 z-10 grid min-h-6 min-w-8 place-items-center px-2 tabular-nums";

/**
 * What the photo says about buying now: «ناموجود», or the percent of a running sale. It lies over the photo, so a sale
 * that starts or ends moves nothing.
 */
export function CardStatusChip({ inStock, priceChange, prices }: PricedCard & { inStock: boolean }) {
  const discount = cardDiscount(useCardPrices({ priceChange, prices }));

  if (!inStock) return <span className={chipClass}>ناموجود</span>;
  if (discount === null) return null;

  return (
    <span className={chipClass}>
      <span>
        {discount.isUpTo ? "تا " : ""}
        {formatNumber(discount.percent)}٪<span className="sr-only"> تخفیف</span>
      </span>
    </span>
  );
}
