import assert from "node:assert/strict";
import test from "node:test";

import { runFeature } from "@test/run-feature";
import { PathnameContext } from "next/dist/shared/lib/hooks-client-context.shared-runtime";
import { createElement, type ReactNode } from "react";

import { useCartBar } from "./bar.feature.client";
import { CartProvider } from "./cart.provider.client";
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

async function barOn(pathname: string, cart = cartOf(line(70, 7, 2), line(80, 8, 1))) {
  const page = await runFeature(() => {
    useCartSeed(cart);

    return useCartBar();
  }, {
    answers: { "GET /cart": cart },
    cookie: "nexload_gid_set=1",
    within: ({ children }: { children: ReactNode }) =>
      createElement(PathnameContext.Provider, { value: pathname }, createElement(CartProvider, null, children)),
  });
  const { now } = page;

  await page.close();

  return now;
}

test("the bar follows a visitor with goods in the cart, with their count and sum", async () => {
  for (const pathname of ["/", "/shop", "/products/cartoon"]) {
    assert.deepEqual(await barOn(pathname), { isShown: true, itemCount: 3, subtotal: 3_000 }, pathname);
  }
});

test("the bar is not there with an empty cart, nor where the page shows the cart itself", async () => {
  assert.equal((await barOn("/", cartOf())).isShown, false);
  for (const pathname of ["/cart", "/checkout"]) assert.equal((await barOn(pathname)).isShown, false, pathname);
});
