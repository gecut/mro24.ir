"use client";

import { usePathname } from "next/navigation";

import { useCart } from "./cart.provider.client";

/** The pages that show the cart and its total themselves. */
const ownCartPages = ["/cart", "/checkout"];

/** The bar that follows the visitor with the count and the sum of the cart, until the cart itself is on the page. */
export function useCartBar() {
  const { cart, itemCount } = useCart();
  const pathname = usePathname() as string | null;
  const isOnCartPage = ownCartPages.some((page) => pathname === page || pathname?.startsWith(`${page}/`));

  return {
    isShown: itemCount > 0 && cart !== null && !isOnCartPage,
    itemCount,
    subtotal: cart?.subtotal ?? 0,
  };
}
