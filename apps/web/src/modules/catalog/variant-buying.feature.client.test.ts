import assert from "node:assert/strict";
import test from "node:test";

import { refusal, runFeature } from "@test/run-feature";

import type { ToastMessage } from "@/shared/lib";

import { CartProvider } from "@/modules/carts/features";

import { useVariantBuying, type VariantToBuy } from "./variant-buying.feature.client";

const item: VariantToBuy = {
  product: { id: 7, image: null, slug: "milk", title: "شیر" },
  unitPrice: 48_000,
  variant: { id: 21, title: "یک لیتری" },
};
const cartWith = (quantity: number) => ({
  id: "c1",
  items: quantity === 0 ? [] : [{
    id: 301,
    lineTotal: quantity * 48_000,
    product: item.product,
    quantity,
    unitPrice: 48_000,
    variant: { id: 21, price: 48_000, stockQuantity: 10, title: "یک لیتری" },
  }],
  subtotal: quantity * 48_000,
});

async function run(answers: Record<string, unknown>, of = item, cookie = "") {
  const told: ToastMessage[] = [];
  const page = await runFeature(() => useVariantBuying(of, { tell: (message) => void told.push(message) }), { answers, cookie, within: CartProvider });

  return { page, told };
}

test("the first press adds one piece once and says so with the name of the product", async () => {
  const { page, told } = await run({ "PUT /cart/items/21": cartWith(1) });

  await page.act(({ add }) => {
    void add();

    return add();
  });

  assert.deepEqual(page.calls, [{ body: { quantity: 1 }, method: "PUT", path: "/cart/items/21" }]);
  assert.equal(page.now.quantity, 1);
  assert.deepEqual(told, [{ description: "شیر", title: "به سبد خرید اضافه شد", tone: "success" }]);
  await page.close();
});

test("the count changes the cart in silence, and 0 takes the product out and says so", async () => {
  const { page, told } = await run({
    "DELETE /cart/items/301": cartWith(0),
    "GET /cart": cartWith(2),
    "PUT /cart/items/21": cartWith(3),
  }, item, "nexload_gid_set=1");

  await page.act(({ change }) => change(3));
  assert.equal(page.now.quantity, 3);
  assert.deepEqual(told, []);
  await page.act(({ change }) => change(0));

  assert.equal(page.now.quantity, 0);
  assert.deepEqual(told, [{ title: "کالا از سبد خرید حذف شد", tone: "info" }]);
  await page.close();
});

test("a refusal goes back to the count of before and says why", async () => {
  const { page, told } = await run({ "PUT /cart/items/21": refusal(409, "CONFLICT", "تعارض") });

  await page.act(({ add }) => add());

  assert.equal(page.now.quantity, 0);
  assert.deepEqual(told, [{ title: "این تعداد از این مدل موجود نیست.", tone: "danger" }]);
  await page.close();
});

test("without a chosen model nothing is added", async () => {
  const { page, told } = await run({}, { ...item, variant: null });

  await page.act(({ add }) => add());
  await page.act(({ change }) => change(2));

  assert.deepEqual([page.now.quantity, page.calls, told], [0, [], []]);
  await page.close();
});
