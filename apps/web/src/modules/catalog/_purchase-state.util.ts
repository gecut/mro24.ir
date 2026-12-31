import { quoteVariantPricing, saleDiscountPercent } from "@repo/contracts/product-pricing";

import type { AwaitedProduct } from "./awaited.types";

export type PurchaseVariant = AwaitedProduct["variants"][number];

/** What one piece costs. */
export type ShownPrice = {
  /** The price to pay. */
  amount: number;
  /** The normal price, to strike through; null while one piece costs it. */
  baseAmount: null | number;
  /** What the sale takes off; null when it is less than one percent. */
  discountPercent: null | number;
};

/** The variants the page lists: a sold-out one stays, so a customer sees that the shop has it. */
export function offeredVariants(variants: readonly PurchaseVariant[]): PurchaseVariant[] {
  return variants.filter((variant) => variant.active);
}

export function isAvailable(variant: PurchaseVariant): boolean {
  return variant.stockQuantity > 0;
}

/** The listed variant with this id, else the first one to buy now, else the first one listed. */
export function selectedVariant(variants: readonly PurchaseVariant[], selectedId: null | PurchaseVariant["id"]): PurchaseVariant | undefined {
  const offered = offeredVariants(variants);

  return offered.find(({ id }) => id === selectedId) ?? offered.find(isAvailable) ?? offered[0];
}

/** The price of a base price and what is really paid, for a card and for a variant alike. */
export function shownPrice(amount: number, baseAmount: null | number): ShownPrice {
  const isLower = baseAmount !== null && amount < baseAmount;

  return {
    amount,
    baseAmount: isLower ? baseAmount : null,
    discountPercent: isLower ? saleDiscountPercent(baseAmount, amount) : null,
  };
}

/** What one piece of the variant costs at `now`, by the price rule the server uses for the cart and the order. */
export function variantPrice(variant: PurchaseVariant, now: Date): ShownPrice {
  const [quote] = quoteVariantPricing(
    [{ baseUnitPrice: variant.price, pricingTiers: [], quantity: 1, sale: variant.sale, variantId: Number(variant.id) }],
    now,
  ).lineQuotes;

  if (!quote) throw new Error("A quote of one variant must have one line");

  return shownPrice(quote.effectiveUnitPrice, quote.baseUnitPrice);
}
