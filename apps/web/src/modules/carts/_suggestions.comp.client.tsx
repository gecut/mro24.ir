"use client";

import { ProductCard } from "@/modules/catalog";
import { SectionHeading } from "@/shared/ui";

import { type SuggestedProduct, useCartSuggestions } from "./suggestions.feature.client";

export type CartSuggestionsProps = {
  popular: ReadonlyArray<SuggestedProduct>;
  title: string;
};

/** Products to add, under the cart and under an empty one. */
export function CartSuggestions({ popular, title }: CartSuggestionsProps) {
  const { products } = useCartSuggestions(popular);

  if (products.length === 0) return null;

  return (
    <section className="space-y-4">
      <SectionHeading title={title} />
      <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4">
        {products.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>
    </section>
  );
}
