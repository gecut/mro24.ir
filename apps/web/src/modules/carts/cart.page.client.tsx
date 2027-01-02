"use client";

import { showToast } from "@/shared/ui";

import type { SuggestedProduct } from "./suggestions.feature.client";

import { CartLine } from "./_line.comp.client";
import { CartLoadError } from "./_load-error.comp";
import { CartPageSkeleton } from "./_page.skeleton";
import { CartSuggestions } from "./_suggestions.comp.client";
import { CartSummary } from "./_summary.comp.client";
import { useCartPage } from "./cart.feature.client";
import { CartEmptyState } from "./empty-state.comp";

export type CartPageProps = {
  /** The visitor has no cart cookie. */
  isEmpty: boolean;
  /** What sells best, for an empty cart. */
  popular: ReadonlyArray<SuggestedProduct>;
};

/** The cart: a card for each product beside the summary, and products that go with it. */
export function CartPage({ isEmpty, popular }: CartPageProps) {
  const { amounts, confirm, isChecking, lines, reload, view } = useCartPage({ isEmpty, tell: showToast });

  if (view === "loading") return <CartPageSkeleton atOnce />;
  if (view === "error") return <CartLoadError onRetry={() => void reload()} />;
  if (view === "empty") {
    return (
      <div className="w-full space-y-8">
        <CartEmptyState />
        <CartSuggestions popular={popular} title="پیشنهادهای فروشگاه" />
      </div>
    );
  }

  return (
    <div className="space-y-10">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:col-span-8 lg:content-start" data-page-frame="">
          {lines.map((line) => (
            <CartLine key={line.item.variant.id} line={line} />
          ))}
        </div>
        <CartSummary amounts={amounts} isChecking={isChecking} onConfirm={() => void confirm()} />
      </div>
      <CartSuggestions popular={popular} title="پیشنهاد محصولات مرتبط" />
    </div>
  );
}
