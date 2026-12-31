"use client";

import { useCartSuggestions } from "@/modules/carts/features";
import { SectionHeader } from "@/shared/ui";

import { ProductCard } from "./product-card.comp";

/** As many as fill the row of four, or two rows of a phone. */
const shownProducts = 4;

/** Products that go with the cart. It stands at the end of a page, because its products come after the page. */
export function CartSuggestions() {
  const { products } = useCartSuggestions();

  if (products.length === 0) return null;

  return (
    <section aria-labelledby="cart-suggestions-title" className="mt-section grid gap-4">
      <SectionHeader id="cart-suggestions-title" title="پیشنهاد برای تکمیل خرید" />
      <ul className="grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-4">
        {products.slice(0, shownProducts).map((product) => (
          <li key={String(product.id)} className="min-w-0">
            <ProductCard product={product} titleAs="h3" />
          </li>
        ))}
      </ul>
    </section>
  );
}
