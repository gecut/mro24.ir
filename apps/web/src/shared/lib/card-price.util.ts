import type { CardPrices } from "./card-prices.hook.client";

export type CardPrice = {
  /** The unit price the card leads with. */
  amount: number;
  /** The normal price of the same variant, struck through while its sale gives `amount`. */
  baseAmount: null | number;
  /** «از» when the variants have a price range. */
  prefix: "از" | null;
};

/** The price a product card shows, or null for a product without a variant to sell. */
export function cardPrice(prices: CardPrices): CardPrice | null {
  // A sale may give a product away; without a normal price behind it, zero means nothing is for sale.
  if (prices.maximumPrice === 0 && prices.basePrice === null) return null;

  return {
    amount: prices.minimumPrice,
    baseAmount: prices.basePrice,
    prefix: prices.minimumPrice === prices.maximumPrice ? null : "از",
  };
}
