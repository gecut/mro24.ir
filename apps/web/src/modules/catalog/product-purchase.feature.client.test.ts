import assert from "node:assert/strict";
import test from "node:test";

import { runFeature } from "@test/run-feature";

import type { ToastMessage } from "@/shared/lib";

import { CartProvider } from "@/modules/carts/features";

import type { PurchaseVariant } from "./_purchase-state.util";
import type { AwaitedProduct } from "./awaited.types";

import { useProductPurchase } from "./product-purchase.feature.client";

const small: PurchaseVariant = { active: true, id: 21, price: 100_000, pricingTiers: [], sale: null, sku: "S-21", stockQuantity: 10, title: "یک کیلو" };
const large: PurchaseVariant = { ...small, id: 22, price: 280_000, stockQuantity: 3, title: "سه کیلو" };
const soldOut: PurchaseVariant = { ...small, id: 23, stockQuantity: 0, title: "ده کیلو" };
const inTime = (ms: number) => new Date(Date.now() + ms).toISOString();

const productWith = (...variants: PurchaseVariant[]) => ({
  asOf: new Date().toISOString(),
  id: 7,
  image: null,
  slug: "rice",
  title: "برنج",
  variants,
}) as unknown as AwaitedProduct;

async function run(product: AwaitedProduct, answers: Record<string, unknown> = {}) {
  const told: ToastMessage[] = [];
  const page = await runFeature(() => useProductPurchase(product, { tell: (message) => void told.push(message) }), { answers, within: CartProvider });

  return { page, told };
}

test("the first variant to buy is chosen, and another one brings its own price and stock", async () => {
  const { page } = await run(productWith(soldOut, small, large));

  assert.deepEqual([page.now?.variants.selected.id, page.now?.price.amount, page.now?.stock, page.now?.isAvailable], [21, 100_000, 10, true]);
  assert.deepEqual(page.now?.variants.offered.map(({ id, isAvailable, isSelected }) => [id, isAvailable, isSelected]), [[23, false, false], [21, true, true], [22, true, false]]);
  await page.act((purchase) => purchase?.variants.select(22));

  assert.deepEqual([page.now.variants.selected.id, page.now.price.amount, page.now.stock], [22, 280_000, 3]);
  await page.close();
});

test("the chosen variant goes into the cart, and the count of another one is its own", async () => {
  const { page, told } = await run(productWith(small, large), {
    "PUT /cart/items/22": {
      id: "c1",
      items: [{ id: 301, lineTotal: 280_000, product: { id: 7, image: null, slug: "rice", title: "برنج" }, quantity: 1, unitPrice: 280_000, variant: { id: 22, title: "سه کیلو" } }],
      subtotal: 280_000,
    },
  });

  await page.act((purchase) => purchase?.variants.select(22));
  await page.act((purchase) => purchase?.cart.add());
  assert.equal(page.now?.cart.quantity, 1);
  assert.equal(told[0]?.title, "به سبد خرید اضافه شد");
  await page.act((purchase) => purchase?.variants.select(21));

  assert.equal(page.now.cart.quantity, 0);
  await page.close();
});

test("the price goes back at the end of the sale while the page is open", async () => {
  const { page } = await run(productWith({ ...small, sale: { endsAt: inTime(150), price: 80_000, startsAt: inTime(-60_000) } }));

  assert.deepEqual(page.now?.price, { amount: 80_000, baseAmount: 100_000, discountPercent: 20 });
  await new Promise((resolve) => setTimeout(resolve, 250));
  await page.act(() => {});

  assert.deepEqual(page.now.price, { amount: 100_000, baseAmount: null, discountPercent: null });
  await page.close();
});

test("a product without a variant on sale has nothing to buy", async () => {
  const { page } = await run(productWith({ ...small, active: false }));

  assert.equal(page.now, null);
  await page.close();
});
