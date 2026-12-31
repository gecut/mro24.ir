"use client";

import { usePathname } from "next/navigation";
import { match, P } from "ts-pattern";

import { useCart } from "@/modules/carts/features";

export type BottomNavigationPlace = "account" | "cart" | "home" | "shop";

/** The main place of the shop that a page belongs to; null for the pages of none, such as an article. */
export function placeOf(pathname: null | string): BottomNavigationPlace | null {
  return match(pathname?.split("/")[1])
    .with(undefined, () => null)
    .with("", () => "home" as const)
    .with("shop", () => "shop" as const)
    .with(P.union("cart", "checkout"), () => "cart" as const)
    .with("profile", () => "account" as const)
    // Every other address of the shop, and the pages that staff write.
    .otherwise(() => null);
}

/** The bar at the bottom of the phone: where the visitor is, and how many pieces wait in the cart. */
export function useSiteChromeBottomNavigation() {
  const { itemCount } = useCart();

  return { cartCount: itemCount, place: placeOf(usePathname() as string | null) };
}
