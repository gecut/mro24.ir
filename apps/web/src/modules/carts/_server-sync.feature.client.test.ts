import assert from "node:assert/strict";
import test from "node:test";

import { runFeature } from "@test/run-feature";
import { useCallback, useRef } from "react";

import { announceSignedIn, announceSignedOut } from "@/shared/lib";
import { listenForSessionChanges } from "@/shared/lib/client";

import type { CartOutcome } from "./_mutations.service";
import type { CartData } from "./_state.types";

import { useCartServerSync } from "./_server-sync.feature.client";
import { initialCartState } from "./_state.service";
import { CartProvider, useCart } from "./cart.provider.client";

const guest = "nexload_gid_set=1";
const cartOf = (quantity: number) => ({
  id: "c",
  items: [{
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
  }],
  subtotal: 1_000 * quantity,
});

/** An answer that the test holds back until it calls `arrive`. */
function held(cart: unknown) {
  let arrive = () => {};
  const answer = new Promise((resolve) => {
    arrive = () => resolve(cart);
  });

  return { answer, arrive: () => arrive() };
}

/** Nobody looks at the tab, so nothing reads the cart again by itself. */
function hideTab() {
  Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "hidden" });
}

test("an answer held over a sign-out does not become the cart that the next write reads", async () => {
  const late = held(cartOf(3));
  const page = await runFeature(() => {
    const serverCartRef = useRef<CartData | null>(null);
    const stateRef = useRef(initialCartState);
    const apply = useCallback(() => {}, []);

    return { ...useCartServerSync({ apply, serverCartRef, stateRef }), serverCartRef };
  }, { answers: { "PUT /cart/items/7": () => late.answer }, cookie: guest });

  listenForSessionChanges();
  hideTab();
  await page.act(({ lineQueue }) => lineQueue().enqueue(7, 3, 1));
  await page.act(() => announceSignedOut());
  await page.act(() => late.arrive());

  assert.equal(page.now.serverCartRef.current, null);
  await page.close();
});

test("an answer held over a sign-out writes nothing, and the next change starts from the next person's cart", async () => {
  const late = held(cartOf(3));
  let saved: unknown = cartOf(2);
  let answer: () => unknown = () => late.answer;
  const page = await runFeature(useCart, {
    answers: { "GET /cart": () => saved, "PUT /cart/items/7": () => answer() },
    cookie: guest,
    within: CartProvider,
  });

  listenForSessionChanges();
  await page.act(({ addItem }) => addItem({ quantity: 1, variantId: 7 }));
  hideTab();
  await page.act(() => announceSignedOut());
  await page.act(() => late.arrive());

  assert.equal(page.now.itemCount, 0);
  assert.equal(page.now.cart, null);

  saved = cartOf(5);
  answer = () => (saved = cartOf(6));
  await page.act(({ addItem }) => addItem({ quantity: 1, variantId: 7 }));

  assert.deepEqual(page.calls.at(-1)?.body, { quantity: 6 });
  assert.equal(page.now.itemCount, 6);
  await page.close();
});

/** The cart of a guest with a change of variant 7 held on its way and one of variant 8 waiting behind it. */
async function oneSentOneWaiting() {
  const late = held(cartOf(3));
  const page = await runFeature(useCart, {
    answers: { "GET /cart": cartOf(2), "PUT /cart/items/7": () => late.answer, "PUT /cart/items/8": cartOf(2) },
    cookie: guest,
    within: CartProvider,
  });
  const waiting: CartOutcome[] = [];

  listenForSessionChanges();
  await page.act(({ addItem }) => addItem({ quantity: 1, variantId: 7 }));
  await page.act(async ({ addItem }) => waiting.push(await addItem({ quantity: 1, variantId: 8 })));
  hideTab();

  return { late, page, waiting };
}

const sent = (calls: { method: string; path: string }[]) => calls.map(({ method, path }) => `${method} ${path}`);

test("a change that still waits at a sign-out is never sent and settles without a message", async () => {
  const { late, page, waiting } = await oneSentOneWaiting();
  let isSettled = false;

  await page.act(() => announceSignedOut());
  assert.deepEqual(waiting, [{ message: null, ok: false }]);
  await page.act(({ flushPendingUpdates }) => flushPendingUpdates().then(() => (isSettled = true)));
  await page.act(() => late.arrive());

  assert.equal(isSettled, true);
  assert.deepEqual(sent(page.calls), ["GET /cart", "PUT /cart/items/7"]);
  assert.equal(page.now.error, null);

  await page.act(({ addItem }) => addItem({ quantity: 1, variantId: 8 }));
  assert.equal(sent(page.calls).at(-1), "PUT /cart/items/8");
  await page.close();
});

test("a sign-in sends the change that still waits", async () => {
  const { late, page, waiting } = await oneSentOneWaiting();

  await page.act(() => announceSignedIn());
  await page.act(() => late.arrive());

  assert.deepEqual(sent(page.calls), ["GET /cart", "PUT /cart/items/7", "PUT /cart/items/8"]);
  assert.deepEqual(waiting, [{ ok: true }]);
  await page.close();
});

test("a press that still waits for the cart at a sign-out is never sent and says why", async () => {
  const late = held(cartOf(2));
  let read: () => unknown = () => late.answer;
  const page = await runFeature(useCart, { answers: { "GET /cart": () => read() }, cookie: guest, within: CartProvider });
  const outcomes: CartOutcome[] = [];

  listenForSessionChanges();
  await page.act(async ({ addItem }) => outcomes.push(await addItem({ quantity: 1, variantId: 7 })));
  hideTab();
  await page.act(() => announceSignedOut());
  read = () => cartOf(0);
  await page.act(() => late.arrive());

  assert.deepEqual(outcomes, [{ message: "از حساب خود خارج شده‌اید. دوباره تلاش کنید.", ok: false }]);
  assert.equal(page.calls.filter(({ method }) => method !== "GET").length, 0);
  await page.close();
});

test("a removal that waits behind an add is sent after a sign-in", async () => {
  const late = held(cartOf(1));
  const empty = { id: "c", items: [], subtotal: 0 };
  const page = await runFeature(useCart, {
    answers: { "DELETE /cart/items/70": empty, "GET /cart": empty, "PUT /cart/items/7": () => late.answer },
    cookie: guest,
    within: CartProvider,
  });

  listenForSessionChanges();
  await page.act(({ addItem }) => addItem({ quantity: 1, variantId: 7 }));
  await page.act(({ updateQuantity }) => updateQuantity(7, 0));
  hideTab();
  await page.act(() => announceSignedIn());
  await page.act(() => late.arrive());

  assert.deepEqual(sent(page.calls), ["GET /cart", "PUT /cart/items/7", "DELETE /cart/items/70"]);
  await page.close();
});

test("a press of the next guest while the old change is still on its way counts from the next guest's cart", async () => {
  const late = held(cartOf(3));
  let saved: unknown = cartOf(2);
  let answer: () => unknown = () => late.answer;
  const page = await runFeature(useCart, {
    answers: { "GET /cart": () => saved, "PUT /cart/items/7": () => answer() },
    cookie: guest,
    within: CartProvider,
  });

  listenForSessionChanges();
  await page.act(({ addItem }) => addItem({ quantity: 1, variantId: 7 }));
  hideTab();
  await page.act(() => announceSignedOut());
  saved = cartOf(5);
  answer = () => (saved = cartOf(6));
  await page.act(({ addItem }) => addItem({ quantity: 1, variantId: 7 }));
  await page.act(() => late.arrive());

  assert.deepEqual(page.calls.at(-1)?.body, { quantity: 6 });
  assert.equal(page.now.itemCount, 6);
  await page.close();
});
