import type { CartData, CartItemData } from "./_state.types";

/** The money of the cart. */
export type CartAmounts = {
  /** The lines at their normal prices. */
  normal: number;
  /** Without the cost of sending, which depends on the address. */
  payable: number;
  /** What the lines cost less than their normal prices; 0 when nothing was saved. */
  saved: number;
};

type PricedCart = Pick<CartData, "subtotal"> & { items: ReadonlyArray<Pick<CartItemData, "savingsAmount">> };

export function cartAmounts({ items, subtotal }: PricedCart): CartAmounts {
  const saved = items.reduce((sum, item) => sum + item.savingsAmount, 0);

  return { normal: subtotal + saved, payable: subtotal, saved };
}
