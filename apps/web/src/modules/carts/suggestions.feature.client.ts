"use client";

import type { InferContractRouterOutputs } from "@orpc/contract";
import type { ApiContract } from "@repo/contracts/api";

import { useEffect, useState } from "react";

import { browserApi } from "@/shared/lib/client";

import { useCart } from "./cart.provider.client";

export type CartSuggestions = ReturnType<typeof useCartSuggestions>;
export type SuggestedProduct = InferContractRouterOutputs<ApiContract>["catalog"]["suggestions"][number];

/** The shop takes no more in one question. */
const maximumProducts = 100;

/**
 * Products that fit the cart: from the same categories, in stock and not in it. The browser asks for them, so the page
 * never waits, and asks again when the products of the cart change, not with every count. Without an answer the last ones stay, or
 * the part stays empty: a suggestion is never worth an error.
 */
export function useCartSuggestions() {
  const { cart } = useCart();
  const [products, setProducts] = useState<SuggestedProduct[]>([]);
  const inCart = new Set((cart?.items ?? []).map(({ product }) => Number(product.id)));
  const question = [...inCart].sort((first, second) => first - second).slice(0, maximumProducts).join(",");

  useEffect(() => {
    if (question === "") return;
    let isWanted = true;

    void browserApi.catalog.suggestions({ productIds: question.split(",").map(Number) }).then(
      (answer) => {
        if (isWanted) setProducts(answer);
      },
      // The API client logged the failure.
      () => undefined,
    );

    return () => {
      isWanted = false;
    };
  }, [question]);

  // Between a change of the cart and the next answer the old list may hold a product that was just added.
  return { products: question === "" ? [] : products.filter(({ id }) => !inCart.has(Number(id))) };
}
