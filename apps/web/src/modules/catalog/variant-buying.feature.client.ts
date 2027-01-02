"use client";

import { useRef } from "react";

import type { Tell } from "@/shared/lib";

import { type CartOutcome, useCart } from "@/modules/carts/features";
import { track } from "@/shared/lib/client";

import type { AwaitedProduct } from "./awaited.types";

export type VariantToBuy = {
  product: Pick<AwaitedProduct, "id" | "image" | "slug" | "title">;
  /** What one piece costs now. */
  unitPrice: number;
  /** Null while the visitor has to choose a model first: there is nothing to add yet. */
  variant: null | Pick<AwaitedProduct["variants"][number], "id" | "title">;
};

/** Buying one variant, from a card, the sheet or the page: the first press adds a piece, then the count changes the cart. */
export function useVariantBuying({ product, unitPrice, variant }: VariantToBuy, { tell }: { tell: Tell }) {
  const { addItem, quantityOf, updateQuantity } = useCart();
  // Knows of a press before the next render, so a double press adds once.
  const isAdding = useRef(false);

  function tellRefusal(outcome: CartOutcome) {
    if (!outcome.ok && outcome.message !== null) tell({ title: outcome.message, tone: "danger" });
  }

  async function add() {
    if (variant === null || isAdding.current) return;
    isAdding.current = true;
    const outcome = await addItem({
      product: { id: product.id, image: product.image, slug: product.slug, title: product.title },
      productTitle: product.title,
      quantity: 1,
      variantId: variant.id,
      variantTitle: variant.title,
    });

    isAdding.current = false;
    tellRefusal(outcome);
    if (!outcome.ok) return;
    tell({ description: product.title, title: "به سبد خرید اضافه شد", tone: "success" });
    track({ amount: unitPrice, name: "add-to-cart", productId: product.id, quantity: 1 });
  }

  /** 0 takes the product out. The shop refuses more than it has, and the count goes back. */
  async function change(next: number) {
    if (variant === null) return;
    const outcome = await updateQuantity(variant.id, Math.max(0, next));

    tellRefusal(outcome);
    if (outcome.ok && next <= 0) tell({ title: "کالا از سبد خرید حذف شد", tone: "info" });
  }

  return {
    add,
    change,
    /** In the cart, also before the shop confirmed it. */
    quantity: variant === null ? 0 : quantityOf(variant.id),
  };
}
