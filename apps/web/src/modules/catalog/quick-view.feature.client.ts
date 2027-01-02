"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

import { isNotFoundError } from "@/shared/lib";
import { apiQueries } from "@/shared/lib/client";

import type { AwaitedProduct } from "./awaited.types";

export type QuickView =
  | { kind: "failed" }
  | { kind: "gone" }
  | { kind: "loading" }
  | { kind: "ready"; product: AwaitedProduct };

/**
 * A product in a sheet over the list. `slug` is the product to show, null while the sheet is closed. The product is read
 * when the sheet opens, so its prices and stock are the ones of now; `useProductPurchase` sells it, as on its own page.
 * Nothing else may read it again while the sheet is open: "loading" drops the chosen variant and count.
 */
export function useQuickView(slug: null | string) {
  const { data, error, isFetching, refetch } = useQuery({
    ...apiQueries.catalog.detail.queryOptions({ input: { slug: slug ?? "" } }),
    enabled: slug !== null,
    // Nothing is kept for the next opening, which shows no old price.
    gcTime: 0,
    staleTime: 0,
  });
  const [last, setLast] = useState<QuickView>({ kind: "loading" });

  function viewOf(): QuickView {
    // Also while it is read again: never the answer from before.
    if (isFetching) return { kind: "loading" };
    if (data) return { kind: "ready", product: data };
    // `browserApi` has logged the failure.
    if (error) return { kind: isNotFoundError(error) ? "gone" : "failed" };

    return { kind: "loading" };
  }

  const view = slug === null ? last : viewOf();

  // While the sheet leaves the screen it keeps what it showed.
  if (view.kind !== last.kind || (view.kind === "ready" && last.kind === "ready" && view.product !== last.product)) setLast(view);

  return {
    retry: () => void refetch(),
    /** `gone`: the shop no longer sells it. `failed`: another try may help. */
    view,
  };
}
