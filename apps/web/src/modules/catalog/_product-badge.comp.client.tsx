"use client";

import { formatNumber } from "@/shared/lib";

import type { AwaitedProduct } from "./awaited.types";

import { usePricingTime } from "./_pricing-time.feature.client";
import { selectedVariant, unitPriceOf, variantQuote } from "./_purchase-state.util";

/** On the picture of the product page: sold out, or the percent of the running sale of the model that is bought first. */
export function ProductBadge({ product }: { product: AwaitedProduct }) {
  const now = usePricingTime(product);
  const variant = selectedVariant(product.variants, "");
  const chipClass =
    "type-label tone-sale rounded-soft pointer-events-none absolute top-0 inset-e-0 z-10 grid min-h-7 min-w-9 place-items-center px-2.5 tabular-nums";

  if (!product.inStock || !variant) return <span className={chipClass}>ناموجود</span>;
  const { discountPercent, pricingSource } = unitPriceOf(variantQuote(variant, 1, now));

  return discountPercent && pricingSource === "sale" ? (
    <span className={chipClass}>
      <span>
        {formatNumber(discountPercent)}٪<span className="sr-only"> تخفیف</span>
      </span>
    </span>
  ) : null;
}
