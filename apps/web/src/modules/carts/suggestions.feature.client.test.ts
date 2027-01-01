import assert from "node:assert/strict";
import test from "node:test";

import { refusal, runFeature } from "@test/run-feature";

import { CartProvider, useCart } from "./cart.provider.client";
import { useCartSeed } from "./seed.feature.client";
import { type SuggestedProduct, useCartSuggestions } from "./suggestions.feature.client";

const line = (id: number, variantId: number, quantity: number, productId = 1) => ({
  appliedTier: null,
  baseUnitPrice: 1_000,
  id,
  lineTotal: 1_000 * quantity,
  nextTier: null,
  pricingSource: "base" as const,
  product: { id: productId, image: null, slug: "beanie", title: "کلاه" },
  quantity,
  savingsAmount: 0,
  unitPrice: 1_000,
  variant: { id: variantId, sku: "KLT-1", title: "عددی" },
});
const cartOf = (...items: ReturnType<typeof line>[]) => ({ id: "c", items, subtotal: items.reduce((sum, { lineTotal }) => sum + lineTotal, 0) });
const suggested = (id: number) => ({ id, title: `کالای ${id}` });

const popular = [1, 2, 3, 4, 5, 6].map(suggested) as unknown as SuggestedProduct[];

const run = (answers: Record<string, unknown>, cart = cartOf(line(70, 7, 2, 1))) => runFeature(() => {
  useCartSeed(cart);

  return { cart: useCart(), suggestions: useCartSuggestions(popular) };
}, { answers, within: CartProvider });
const idsOf = (page: Awaited<ReturnType<typeof run>>) => page.now.suggestions.products.map(({ id }) => id);
const questions = (page: Awaited<ReturnType<typeof run>>) => page.calls.filter(({ path }) => path.startsWith("/catalog/suggestions")).length;

test("the suggestions are asked for the products of the cart, again only when those change, and never hold one of them", async () => {
  let answer = [suggested(5), suggested(6)];
  const page = await run({
    "GET /catalog/suggestions": () => answer,
    "PUT /cart/items/7": cartOf(line(70, 7, 3, 1)),
    "PUT /cart/items/8": cartOf(line(70, 7, 3, 1), line(80, 8, 1, 5)),
  });

  assert.deepEqual(idsOf(page), [5, 6]);
  await page.act(({ cart }) => cart.updateQuantity(7, 3));
  assert.equal(questions(page), 1);
  // The shop still answers with the product that was just added; the visitor does not see it again.
  answer = [suggested(5), suggested(9)];
  await page.act(({ cart }) => cart.addItem({ quantity: 1, variantId: 8 }));
  assert.equal(questions(page), 2);
  assert.deepEqual(idsOf(page), [9]);
  await page.close();
});

test("an empty cart asks nothing and shows what sells best, four at most", async () => {
  const page = await run({}, cartOf());

  assert.deepEqual([idsOf(page), questions(page)], [[1, 2, 3, 4], 0]);
  await page.close();
});

test("a cart that nothing goes with shows what sells best without its own products", async () => {
  const page = await run({ "GET /catalog/suggestions": [] });

  assert.deepEqual(idsOf(page), [2, 3, 4, 5]);
  await page.close();
});

test("a failed question leaves the part empty", async () => {
  const page = await run({ "GET /catalog/suggestions": () => refusal(503, "SERVICE_UNAVAILABLE", "بعداً تلاش کنید.") });

  assert.deepEqual(idsOf(page), []);
  await page.close();
});
