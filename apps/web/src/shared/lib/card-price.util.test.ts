import assert from "node:assert/strict";
import test from "node:test";

import { cardPrice } from "./card-price.util";

const prices = {
  basePrice: null,
  discountPercent: null,
  maximumPrice: 100_000,
  minimumPrice: 100_000,
  minimumTierPrice: null,
  quantityPrices: [],
};

test("a product with a price range shows its entry price with «از»", () => {
  assert.deepEqual(cardPrice({ ...prices, maximumPrice: 500_000 }), {
    amount: 100_000,
    baseAmount: null,
    prefix: "از",
  });
});

test("a product with one price shows that price without a prefix", () => {
  assert.equal(cardPrice(prices)?.prefix, null);
});

test("a sale strikes the normal price of the variant it belongs to", () => {
  const onSale = { ...prices, basePrice: 125_000, discountPercent: 20 };

  assert.deepEqual(cardPrice(onSale), { amount: 100_000, baseAmount: 125_000, prefix: null });
});

test("a product without a variant to sell has no price, never a price of zero", () => {
  assert.equal(cardPrice({ ...prices, maximumPrice: 0, minimumPrice: 0 }), null);
});
