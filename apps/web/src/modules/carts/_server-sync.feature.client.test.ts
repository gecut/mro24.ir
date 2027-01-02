import assert from "node:assert/strict";
import test from "node:test";

import { runFeature } from "@test/run-feature";
import { useCallback, useRef } from "react";

import { announceSignedOut } from "@/shared/lib";
import { listenForSessionChanges } from "@/shared/lib/client";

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
