import assert from "node:assert/strict";
import test from "node:test";

import type { PurchaseVariant } from "./_purchase-state.util";

import { isAvailable, offeredVariants, selectedVariant, shownPrice, variantPrice } from "./_purchase-state.util";

const startsAt = "2026-12-20T08:30:00.000Z";
const endsAt = "2026-12-29T14:30:00.000Z";

const small: PurchaseVariant = { active: true, id: 11, price: 100_000, pricingTiers: [], sale: null, sku: "S-11", stockQuantity: 50, title: "یک کیلو" };
const large: PurchaseVariant = { ...small, id: 12, price: 250_000, stockQuantity: 2, title: "سه کیلو" };
const soldOut: PurchaseVariant = { ...large, id: 13, stockQuantity: 0 };
const variants = [soldOut, small, large];

test("the page lists every active variant, the sold-out ones too", () => {
  assert.deepEqual(offeredVariants(variants), variants);
  assert.deepEqual(offeredVariants([{ ...small, active: false }, large]), [large]);
  assert.deepEqual([isAvailable(soldOut), isAvailable(large)], [false, true]);
});

test("the chosen variant is selected, else the first one to buy, else the first one of the list", () => {
  assert.equal(selectedVariant(variants, 12), large);
  assert.equal(selectedVariant(variants, 999), small);
  assert.equal(selectedVariant(variants, null), small);
  assert.equal(selectedVariant([soldOut], null), soldOut);
  assert.equal(selectedVariant([{ ...small, active: false }], null), undefined);
});

test("a sale changes the price exactly at its first moment and at its end", () => {
  const onSale = { ...small, sale: { endsAt, price: 88_000, startsAt } };
  const normal = { amount: 100_000, baseAmount: null, discountPercent: null };

  assert.deepEqual(variantPrice(onSale, new Date("2026-12-20T08:29:59.999Z")), normal);
  assert.deepEqual(variantPrice(onSale, new Date(startsAt)), { amount: 88_000, baseAmount: 100_000, discountPercent: 12 });
  assert.deepEqual(variantPrice(onSale, new Date(endsAt)), normal);
});

test("a normal price that is not higher is not struck through", () => {
  assert.deepEqual(shownPrice(100_000, null), { amount: 100_000, baseAmount: null, discountPercent: null });
  assert.deepEqual(shownPrice(100_000, 100_000), { amount: 100_000, baseAmount: null, discountPercent: null });
});
