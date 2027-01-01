"use client";

import type { PricedCard } from "@/shared/lib/client";

import { useCardPrices } from "@/shared/lib/client";

import { type ShownPrice, shownPrice } from "./_purchase-state.util";

/** The price of a card at this moment, or null for a product without a variant to sell. */
export function useCardPrice(card: PricedCard): null | ShownPrice {
  const { basePrice, maximumPrice, minimumPrice } = useCardPrices(card);

  // A sale may give a product away; without a normal price behind it, zero means nothing is for sale.
  return maximumPrice === 0 && basePrice === null ? null : shownPrice(minimumPrice, basePrice);
}
