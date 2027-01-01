"use client";

import { useState } from "react";

import type { Tell } from "@/shared/lib";

import type { SoldProduct } from "./awaited.types";

import { usePricingTime } from "./_pricing-time.feature.client";
import * as purchase from "./_purchase-state.util";
import { useVariantBuying } from "./variant-buying.feature.client";

export type ProductPurchase = NonNullable<ReturnType<typeof useProductPurchase>>;

/** Stands in for a product that the sheet still waits for: it has nothing to sell. */
const awaitedProduct = { asOf: new Date(0).toISOString(), id: 0, image: null, slug: "", title: "", variants: [] };

/**
 * Buying a product, in its sheet and on its page: the chosen variant, what it costs now, and the cart. Null when no variant
 * is on sale at all, and while there is no product yet.
 */
export function useProductPurchase(awaited: null | SoldProduct, { tell }: { tell: Tell }) {
  const product = awaited ?? awaitedProduct;
  const now = usePricingTime(product);
  const [chosenId, setChosenId] = useState<null | purchase.PurchaseVariant["id"]>(null);
  const selected = purchase.selectedVariant(product.variants, chosenId) ?? null;
  const price = selected && purchase.variantPrice(selected, now);
  const cart = useVariantBuying({ product, unitPrice: price?.amount ?? 0, variant: selected }, { tell });

  if (selected === null || price === null) return null;

  return {
    cart,
    isAvailable: purchase.isAvailable(selected),
    price,
    /** The most of the selected variant that the cart can hold. */
    stock: selected.stockQuantity,
    variants: {
      offered: purchase.offeredVariants(product.variants).map((variant) => ({
        id: variant.id,
        isAvailable: purchase.isAvailable(variant),
        isSelected: variant.id === selected.id,
        title: variant.title,
      })),
      select: setChosenId,
      selected,
    },
  };
}
