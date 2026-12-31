import assert from "node:assert/strict";
import test from "node:test";

import { refusal, runFeature } from "@test/run-feature";
import { PathnameContext } from "next/dist/shared/lib/hooks-client-context.shared-runtime";
import { act, createElement, type ReactNode, Suspense, use } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";

import { CartProvider, useCart, useCartOpener } from "./cart.provider.client";

const guest = "nexload_gid_set=1";
const line = (quantity: number) => ({
  appliedTier: null,
  baseUnitPrice: 1_000,
  id: 70,
  lineTotal: 1_000 * quantity,
  nextTier: null,
  pricingSource: "base",
  product: { id: 1, image: null, slug: "beanie", title: "کلاه" },
  quantity,
  savingsAmount: 0,
  unitPrice: 1_000,
  variant: { id: 7, sku: "KLT-1", title: "مشکی" },
});
const cartOf = (quantity: number) => ({ id: "c", items: quantity > 0 ? [line(quantity)] : [], subtotal: 1_000 * quantity });

/** The provider on the page with this address. */
const on = (pathname: string) =>
  function Page({ children }: { children: ReactNode }) {
    return createElement(PathnameContext.Provider, { value: pathname }, createElement(CartProvider, null, children));
  };
const paths = (calls: { method: string; path: string }[]) => calls.map(({ method, path }) => `${method} ${path}`);

test("a visitor with a cart finds it on every page", async () => {
  const page = await runFeature(useCart, { answers: { "GET /cart": cartOf(2) }, cookie: guest, within: on("/shop") });

  assert.deepEqual(paths(page.calls), ["GET /cart"]);
  assert.equal(page.now.itemCount, 2);
  assert.equal(page.now.status, "ready");
  await page.close();
});

test("the browser does not ask for the cart on the cart page, whose server brings it", async () => {
  const page = await runFeature(useCart, { cookie: guest, within: on("/cart") });

  assert.deepEqual(page.calls, []);
  assert.equal(page.now.status, "idle");
  await page.close();
});

test("a visitor who only looks has an empty cart without a call", async () => {
  const page = await runFeature(useCart, { within: on("/shop") });

  assert.deepEqual(page.calls, []);
  assert.equal(page.now.status, "ready");
  assert.equal(page.now.isEmpty, true);
  await page.close();
});

test("an added product opens the cart at once and counts from what is in it", async () => {
  let opened = 0;
  let saved = cartOf(2);
  const page = await runFeature(() => {
    useCartOpener(countOpening);

    return useCart();
  }, {
    answers: {
      "GET /cart": () => saved,
      "PUT /cart/items/7": () => (saved = cartOf(3)),
    },
    cookie: guest,
    within: on("/shop"),
  });

  function countOpening() {
    opened += 1;
  }

  await page.act(({ addItem }) => {
    const change = addItem({ quantity: 1, variantId: 7 });

    // Before the shop has answered.
    assert.equal(opened, 1);

    return change;
  });
  assert.deepEqual(paths(page.calls), ["GET /cart", "PUT /cart/items/7"]);
  assert.deepEqual(page.calls[1]?.body, { quantity: 3 });
  assert.equal(page.now.itemCount, 3);
  await page.act(({ openCart }) => openCart());
  assert.equal(opened, 2);
  await page.close();
});

test("a refused product leaves the cart as it was and answers with the reason", async () => {
  const page = await runFeature(useCart, {
    answers: { "GET /cart": cartOf(2), "PUT /cart/items/7": refusal(409, "CONFLICT", "درخواست با وضعیت فعلی سازگار نیست.") },
    cookie: guest,
    within: on("/shop"),
  });
  let outcome: unknown;

  await page.act(async ({ addItem }) => {
    outcome = await addItem({ quantity: 1, variantId: 7 });
  });
  assert.deepEqual(outcome, { message: "این تعداد از این مدل موجود نیست.", ok: false });
  assert.equal(page.now.itemCount, 2);
  assert.equal(page.now.pendingItemIds.size, 0);
  await page.close();
});

test("a part that comes alive after the cart is loaded first matches the page of the server", async () => {
  const browser = await runFeature(() => null, { answers: { "GET /cart": cartOf(2) }, cookie: guest, isWhole: true });
  const Page = on("/shop");
  const seen: number[] = [];
  const errors: unknown[] = [];
  let code: Promise<void> | null = null;
  let arrive = () => {};

  // The browser gets the code of this part late; the server had it.
  function Late() {
    if (code) use(code);
    const { itemCount } = useCart();

    seen.push(itemCount);

    return itemCount > 0 ? createElement("b", null, itemCount) : createElement("i");
  }

  const page = createElement(Page, null, createElement(Suspense, { fallback: null }, createElement(Late)));
  const container = document.body.appendChild(document.createElement("div"));

  container.innerHTML = renderToString(page);
  seen.length = 0;
  code = new Promise((resolve) => {
    arrive = resolve;
  });
  let root: ReturnType<typeof hydrateRoot> | undefined;

  await browser.act(() => {
    root = hydrateRoot(container, page, { onRecoverableError: (error) => errors.push(error) });
  });
  assert.deepEqual(paths(browser.calls), ["GET /cart"]);
  await browser.act(() => arrive());

  assert.deepEqual(errors, []);
  assert.equal(seen[0], 0);
  assert.equal(container.textContent, "2");
  await act(async () => root?.unmount());
  await browser.close();
});
