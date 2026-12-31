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

/** One row of the grid, or two rows of a phone. */
const shownProducts = 4;

/**
 * Products that fit the cart: from the same categories, in stock and not in it. The browser asks for them, so the page
 * never waits, and asks again when the products of the cart change, not with every count. `popular` stands in for an empty
 * cart and for an answer without products. A failed first question shows none: a suggestion is never worth an error.
 */
export function useCartSuggestions(popular: ReadonlyArray<SuggestedProduct>) {
  const { cart } = useCart();
  const [answer, setAnswer] = useState<null | SuggestedProduct[]>(null);
  const inCart = new Set((cart?.items ?? []).map(({ product }) => Number(product.id)));
  const question = [...inCart].sort((first, second) => first - second).slice(0, maximumProducts).join(",");
  const isEmpty = question === "";

  useEffect(() => {
    if (question === "") return;
    let isWanted = true;

    void browserApi.catalog.suggestions({ productIds: question.split(",").map(Number) }).then(
      (products) => {
        if (isWanted) setAnswer(products);
      },
      // The API client logged the failure.
      () => undefined,
    );

    return () => {
      isWanted = false;
    };
  }, [question]);

  // Between a change of the cart and the next answer the old list may hold a product that was just added.
  const isOutside = ({ id }: SuggestedProduct) => !inCart.has(Number(id));
  const fitting = isEmpty ? [] : (answer ?? []).filter(isOutside);
  const shown = fitting.length > 0 || (!isEmpty && answer === null) ? fitting : popular.filter(isOutside);

  return { products: shown.slice(0, shownProducts) };
}
