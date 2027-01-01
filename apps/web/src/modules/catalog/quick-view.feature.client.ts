"use client";

import { useEffect, useRef, useState } from "react";

import { isNotFoundError } from "@/shared/lib";
import { browserApi } from "@/shared/lib/client";

import type { AwaitedProduct } from "./awaited.types";

export type QuickView =
  | { kind: "failed" }
  | { kind: "gone" }
  | { kind: "loading" }
  | { kind: "ready"; product: AwaitedProduct };

/**
 * A product in a sheet over the list. `slug` is the product to show, null while the sheet is closed. The product is read
 * when the sheet opens, so its prices and stock are the ones of now; `useProductPurchase` sells it, as on its own page.
 */
export function useQuickView(slug: null | string) {
  const [shown, setShown] = useState<{ slug: string; view: QuickView } | null>(null);
  const [attempt, setAttempt] = useState(0);
  const lastRead = useRef(0);

  useEffect(() => {
    if (slug === null) return;
    const own = ++lastRead.current;
    const show = (view: QuickView) => {
      if (own === lastRead.current) setShown({ slug, view });
    };

    show({ kind: "loading" });
    void browserApi.catalog.detail({ slug }).then(
      (product) => show({ kind: "ready", product }),
      (error: unknown) => show({ kind: isNotFoundError(error) ? "gone" : "failed" }),
    );

    return () => {
      lastRead.current += 1;
    };
  }, [attempt, slug]);

  // While the sheet leaves the screen it keeps its product.
  const view: QuickView = shown !== null && (slug === null || shown.slug === slug) ? shown.view : { kind: "loading" };

  return {
    retry: () => setAttempt((count) => count + 1),
    /** `gone`: the shop no longer sells it. `failed`: another try may help. */
    view,
  };
}
