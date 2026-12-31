import assert from "node:assert/strict";
import test from "node:test";

import { AppRouterContext, type AppRouterInstance } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { renderToStaticMarkup } from "react-dom/server";

import { CartProvider } from "@/modules/carts/features";
import { OverlayProvider } from "@/shared/ui";

import { ProductCard, type ProductCardProduct } from "./product-card.comp";

const prices = {
  basePrice: null,
  discountPercent: null,
  maximumPrice: 1_250_000,
  minimumPrice: 1_250_000,
  minimumTierPrice: null,
  quantityPrices: [],
};

const product: ProductCardProduct = {
  hoverImage: null,
  id: 7,
  image: null,
  inStock: true,
  priceChange: null,
  prices,
  slug: "autumn-beanie",
  soleVariant: { id: 70, title: "عددی" },
  title: "کلاه تریکو پاییزی",
};

const sale = { ...prices, basePrice: 1_250_000, discountPercent: 20, maximumPrice: 1_000_000, minimumPrice: 1_000_000 };

const render = (changes: Partial<ProductCardProduct> = {}) =>
  renderToStaticMarkup(
    <AppRouterContext value={{} as AppRouterInstance}><CartProvider><OverlayProvider><ProductCard product={{ ...product, ...changes }} /></OverlayProvider></CartProvider></AppRouterContext>,
  );

test("a product without a sale shows one price and no struck price", () => {
  const html = render();

  assert.match(html, /۱٬۲۵۰٬۰۰۰/);
  assert.doesNotMatch(html, /<del|٪/);
});

test("a sale shows the struck normal price and its percent", () => {
  const html = render({ prices: sale });

  assert.match(html, /<del aria-hidden="false"[^>]*>.*۱٬۲۵۰٬۰۰۰<\/del>/);
  assert.match(html, /۲۰٪<span class="sr-only"> تخفیف/);
});

test("a sale that starts within the hour is not told, but the row already keeps its room", () => {
  const html = render({ priceChange: { ...sale, at: "2026-12-27T10:00:00.000Z" } });

  assert.match(html, /<del aria-hidden="true" class="[^"]*\binvisible\b/);
  assert.doesNotMatch(html, /٪|۱٬۰۰۰٬۰۰۰/);
});

test("a sold-out product says so instead of a discount", () => {
  const html = render({ inStock: false, prices: sale });

  assert.match(html, /ناموجود/);
  assert.doesNotMatch(html, /٪|<del/);
});

test("a product without a variant to sell never shows a price of zero", () => {
  const html = render({ inStock: false, prices: { ...prices, maximumPrice: 0, minimumPrice: 0 } });

  assert.doesNotMatch(html, /تومان/);
});
