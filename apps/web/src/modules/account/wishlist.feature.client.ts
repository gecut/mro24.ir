"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";

import { useWishedProducts } from "@/shared/lib/client";

import type { WishlistProduct } from "./profile.types";

/** The products that are still on the wishlist. A heart on a card takes its product off. */
export function useAccountWishlist(initial: WishlistProduct[]): WishlistProduct[] {
  const router = useRouter();
  const wished = useWishedProducts();
  /** The products without a card that the server was asked for: a product that the shop no longer sells stays without one. */
  const askedFor = useRef<ReadonlySet<number | string>>(new Set());

  useEffect(() => {
    if (!wished) return;
    const missing = new Set([...wished].filter((id) => initial.every((product) => product.id !== id)));
    const isAsked = [...missing].every((id) => askedFor.current.has(id));

    askedFor.current = missing;
    if (isAsked) return;
    router.refresh();
  }, [initial, router, wished]);

  // The server knows the cards, and the hearts on the page and in the other tabs decide which of them stay.
  return wished ? initial.filter(({ id }) => wished.has(id)) : initial;
}
