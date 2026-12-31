"use client";

import type { InferContractRouterOutputs } from "@orpc/contract";
import type { ApiContract } from "@repo/contracts/api";

import { useRef, useState } from "react";

import type { Notice } from "@/shared/lib";

import { track } from "@/shared/lib/client";

import type { CartOutcome } from "./_mutations.service";

import { useCart } from "./cart.provider.client";

type ListedProduct = InferContractRouterOutputs<ApiContract>["catalog"]["listing"]["items"][number];

/** What a card has to know of its product to sell it. */
export type CardPurchaseProduct = Pick<ListedProduct, "id" | "image" | "inStock" | "prices" | "slug" | "soleVariant" | "title">;

export type CardPurchase = ReturnType<typeof useCardPurchase>;

/**
 * Buying from a card: the first press puts one piece into the cart and the next ones change the count, without opening
 * the cart. A product with a choice of models is bought on its page or in the quick view.
 */
export function useCardPurchase({ id, image, inStock, prices, slug, soleVariant, title }: CardPurchaseProduct) {
  const { addItem, pendingItemIds, quantityOf, updateQuantity } = useCart();
  const [notice, setNotice] = useState<Notice | null>(null);
  // Knows of a press before the next render, so a double press adds once.
  const isAdding = useRef(false);
  const quantity = soleVariant === null ? 0 : quantityOf(soleVariant.id);

  function report(outcome: CartOutcome) {
    setNotice(outcome.ok ? null : { text: outcome.message, tone: "danger" });
  }

  async function add() {
    if (soleVariant === null || isAdding.current) return;
    isAdding.current = true;
    const outcome = await addItem({
      product: { id, image, slug, title },
      productTitle: title,
      quantity: 1,
      variantId: soleVariant.id,
      variantTitle: soleVariant.title,
    }, { isQuiet: true });

    isAdding.current = false;
    report(outcome);
    if (outcome.ok) track({ amount: prices.minimumPrice, name: "add-to-cart", productId: id, quantity: 1 });
  }

  /** 0 takes the product out. The shop refuses more than it has, and the count goes back. */
  async function change(next: number) {
    if (soleVariant !== null) report(await updateQuantity(soleVariant.id, Math.max(0, next)));
  }

  return {
    add,
    /** False with a choice of models, and for a sold-out product that is not in the cart. */
    canBuy: soleVariant !== null && (inStock || quantity > 0),
    change,
    /** The visitor has to choose a model first. */
    hasChoice: soleVariant === null,
    /** A change is on its way; the count shows it already. */
    isPending: soleVariant !== null && pendingItemIds.has(soleVariant.id),
    notice,
    /** In the cart, also before the shop confirmed it. */
    quantity,
  };
}
