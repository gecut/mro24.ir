import assert from "node:assert/strict";
import test from "node:test";

import { refusal, runFeature } from "@test/run-feature";
import { useCallback, useState } from "react";

import { type CardPurchaseProduct, useCardPurchase } from "./card-purchase.feature.client";
import { CartProvider, useCartOpener } from "./cart.provider.client";
import { useCartSeed } from "./seed.feature.client";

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
const product = {
  id: 1,
  image: null,
  inStock: true,
  prices: { minimumPrice: 1_000 },
  slug: "beanie",
  soleVariant: { id: 7, title: "عددی" },
  title: "کلاه",
} as unknown as CardPurchaseProduct;

const run = (answers: Record<string, unknown> = {}, { of = product, seed = cartOf() } = {}) => runFeature(() => {
  const [opened, countOpened] = useState(0);

  useCartSeed(seed);
  useCartOpener(useCallback(() => countOpened((count) => count + 1), []));

  return { card: useCardPurchase(of), opened };
}, { answers, within: CartProvider });

test("the first press adds one piece once, shows it at once and leaves the cart closed", async () => {
  const page = await run({ "PUT /cart/items/7": cartOf(line(70, 7, 1)) });

  assert.deepEqual([page.now.card.canBuy, page.now.card.quantity], [true, 0]);
  await page.act(({ card }) => {
    void card.add();

    return card.add();
  });

  assert.deepEqual(page.calls.map(({ body }) => body), [{ quantity: 1 }]);
  assert.deepEqual([page.now.card.quantity, page.now.card.isPending, page.now.card.notice, page.now.opened], [1, false, null, 0]);
  await page.close();
});

test("the count changes from the card, and 0 takes the product out", async () => {
  const page = await run(
    { "DELETE /cart/items/70": cartOf(), "PUT /cart/items/7": cartOf(line(70, 7, 3)) },
    { seed: cartOf(line(70, 7, 2)) },
  );

  assert.equal(page.now.card.quantity, 2);
  await page.act(({ card }) => card.change(3));
  assert.equal(page.now.card.quantity, 3);
  await page.act(({ card }) => card.change(0));
  assert.equal(page.now.card.quantity, 0);
  await page.close();
});

test("more than the shop has goes back to the count of before and says why", async () => {
  const page = await run(
    { "GET /cart": cartOf(line(70, 7, 2)), "PUT /cart/items/7": () => refusal(409, "CONFLICT", "تعارض") },
    { seed: cartOf(line(70, 7, 2)) },
  );

  await page.act(({ card }) => card.change(3));
  assert.equal(page.now.card.quantity, 2);
  assert.deepEqual(page.now.card.notice, { text: "این تعداد از این مدل موجود نیست.", tone: "danger" });
  await page.close();
});

test("a product with a choice of models is not bought from the card, and a sold-out one only leaves the cart", async () => {
  const withChoice = await run({}, { of: { ...product, soleVariant: null } });

  assert.deepEqual([withChoice.now.card.canBuy, withChoice.now.card.hasChoice], [false, true]);
  await withChoice.act(({ card }) => card.add());
  assert.deepEqual(withChoice.calls, []);
  await withChoice.close();

  const soldOut = await run({}, { of: { ...product, inStock: false } });

  assert.equal(soldOut.now.card.canBuy, false);
  await soldOut.close();
  const inCart = await run({}, { of: { ...product, inStock: false }, seed: cartOf(line(70, 7, 1)) });

  assert.equal(inCart.now.card.canBuy, true);
  await inCart.close();
});
