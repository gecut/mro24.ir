import assert from "node:assert/strict";
import test from "node:test";

import { refusal, runFeature } from "@test/run-feature";

import type { ToastMessage } from "@/shared/lib";

import type { CartData } from "./_state.types";

import { useCartPage } from "./cart.feature.client";
import { CartProvider } from "./cart.provider.client";
import { useCartSeed } from "./seed.feature.client";

const line = (quantity: number) => ({
  appliedTier: null,
  baseUnitPrice: 1_200,
  id: 70,
  lineTotal: 1_000 * quantity,
  nextTier: null,
  pricingSource: "sale" as const,
  product: { id: 1, image: null, slug: "beanie", title: "کلاه" },
  quantity,
  savingsAmount: 200 * quantity,
  unitPrice: 1_000,
  variant: { id: 7, sku: "KLT-1", title: "مشکی" },
});
const cartOf = (quantity: number): CartData => ({ id: "c", items: quantity > 0 ? [line(quantity)] : [], subtotal: 1_000 * quantity });
const member = { displayName: "سارا رضایی", id: 3 };

/** The cart page of a member, whose server brought the cart along; `told` holds every message. */
async function run({ answers = {}, cookie = "nexload_sid_set=1", isEmpty = false, seed = cartOf(2) as CartData | null } = {}) {
  const told: ToastMessage[] = [];
  const page = await runFeature(() => {
    useCartSeed(seed);

    return useCartPage({ isEmpty, tell: (message) => void told.push(message) });
  }, { answers: { "GET /auth/me": member, ...answers } as Record<string, unknown>, cookie, within: CartProvider });

  return Object.assign(page, { told });
}
const paths = (calls: { method: string; path: string }[]) => calls.map(({ method, path }) => `${method} ${path}`);
const signedOut = refusal(401, "UNAUTHORIZED", "وارد شوید.");

test("the summary shows the normal prices, the saving and what is paid", async () => {
  const page = await run();

  assert.deepEqual(page.now.amounts, { normal: 2_400, payable: 2_000, saved: 400 });
  assert.equal(page.now.view, "items");
  await page.close();
});

test("a changed count is saved without a word, and more than the shop has says why", async () => {
  let isRefused = false;
  const page = await run({
    answers: {
      "GET /cart": cartOf(3),
      "PUT /cart/items/7": () => (isRefused ? refusal(409, "CONFLICT", "درخواست با وضعیت فعلی سازگار نیست.") : cartOf(3)),
    },
  });

  await page.act(({ lines }) => lines[0]?.setQuantity(3));
  assert.equal(page.now.lines[0]?.item.quantity, 3);
  assert.deepEqual(page.told, []);
  isRefused = true;
  await page.act(({ lines }) => lines[0]?.setQuantity(9));

  assert.equal(page.now.lines[0].item.quantity, 3);
  assert.deepEqual(page.told, [{ title: "این تعداد از این مدل موجود نیست.", tone: "danger" }]);
  await page.close();
});

test("the bin and a count of 0 both take the product out and say so", async () => {
  for (const takeOut of ["remove", "zero"] as const) {
    const page = await run({ answers: { "DELETE /cart/items/70": cartOf(0) } });

    await page.act(({ lines }) => (takeOut === "remove" ? lines[0]?.remove() : lines[0]?.setQuantity(0)));

    assert.equal(page.now.view, "empty");
    assert.deepEqual(page.told, [{ title: "کالا از سبد خرید حذف شد", tone: "info" }]);
    await page.close();
  }
});

test("a member goes on to the checkout when the session is checked and the cart is saved", async () => {
  let save = () => {};
  const page = await run({
    answers: {
      "PUT /cart/items/7": () => new Promise((resolve) => {
        save = () => resolve(cartOf(3));
      }),
    },
  });

  await page.act(({ lines }) => lines[0]?.setQuantity(3));
  await page.act(({ confirm }) => {
    void confirm();

    return confirm();
  });
  assert.deepEqual(paths(page.calls), ["PUT /cart/items/7", "GET /auth/me"]);
  assert.equal(page.now.isChecking, true);
  assert.deepEqual(page.router, []);
  await page.act(() => save());

  assert.deepEqual(page.router, ["push /checkout"]);
  assert.equal(page.now.isChecking, false);
  assert.deepEqual(page.gates, []);
  await page.close();
});

test("a guest and a member whose session ended sign in first, each with their own reason, and then go on", async () => {
  const visitors = [
    { cookie: "nexload_gid_set=1", reason: "برای انتخاب آدرس تحویل و ثبت سفارش، لطفاً وارد حساب کاربری خود شوید." },
    { cookie: "nexload_sid_set=1", reason: "نشست کاربری شما منقضی شده است. برای انتخاب آدرس و ادامه خرید دوباره وارد شوید." },
  ];

  for (const { cookie, reason } of visitors) {
    const page = await run({ answers: { "GET /auth/me": signedOut }, cookie });

    await page.act(({ confirm }) => confirm());
    assert.deepEqual(page.gates.map((gate) => gate.reason), [reason]);
    assert.deepEqual(page.router, []);
    assert.equal(page.now.isChecking, false);
    await page.act(() => page.gates[0]?.onSignedIn?.());

    assert.deepEqual(page.router, ["push /checkout"]);
    await page.close();
  }
});

test("a shop that does not answer about the session closes no way: the checkout asks for it itself", async () => {
  const page = await run({ answers: { "GET /auth/me": refusal(503, "SERVICE_UNAVAILABLE", "بعداً تلاش کنید.") } });

  await page.act(({ confirm }) => confirm());

  assert.deepEqual(page.router, ["push /checkout"]);
  assert.deepEqual(page.gates, []);
  await page.close();
});

test("a visitor without a cart sees the empty cart before the cart is there", async () => {
  const page = await runFeature(() => useCartPage({ isEmpty: true, tell: () => {} }), { within: CartProvider });

  assert.equal(page.now.view, "empty");
  await page.close();
});

test("a cart that never loaded can be read again", async () => {
  const page = await run({ answers: { "GET /cart": cartOf(1) }, cookie: "nexload_gid_set=1", seed: null });

  assert.equal(page.now.view, "error");
  await page.act(({ reload }) => reload());
  assert.equal(page.now.view, "items");
  assert.equal(page.now.lines.length, 1);
  await page.close();
});
