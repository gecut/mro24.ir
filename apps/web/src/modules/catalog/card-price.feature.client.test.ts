import assert from "node:assert/strict";
import test from "node:test";

import { runFeature } from "@test/run-feature";

import { useCardPrice } from "./card-price.feature.client";

const prices = { basePrice: null, discountPercent: null, maximumPrice: 100_000, minimumPrice: 100_000, minimumTierPrice: null, quantityPrices: [] };
const inTime = (ms: number) => new Date(Date.now() + ms).toISOString();

test("a card shows the lowest price, and strikes the normal one through during a sale with its own percent", async () => {
  const page = await runFeature(() => [
    useCardPrice({ priceChange: null, prices: { ...prices, maximumPrice: 300_000 } }),
    // Another variant has the larger discount; the chip belongs to the price that the card shows.
    useCardPrice({ priceChange: null, prices: { ...prices, basePrice: 125_000, discountPercent: 35 } }),
  ]);

  assert.deepEqual(page.now, [
    { amount: 100_000, baseAmount: null, discountPercent: null },
    { amount: 100_000, baseAmount: 125_000, discountPercent: 20 },
  ]);
  await page.close();
});

test("the price changes at the end of the sale while the page is open", async () => {
  const at = inTime(150);
  const page = await runFeature(() => useCardPrice({ priceChange: { ...prices, at, maximumPrice: 125_000, minimumPrice: 125_000 }, prices: { ...prices, basePrice: 125_000, discountPercent: 20 } }));

  assert.equal(page.now?.amount, 100_000);
  await new Promise((resolve) => setTimeout(resolve, 250));
  await page.act(() => {});
  assert.deepEqual(page.now, { amount: 125_000, baseAmount: null, discountPercent: null });
  await page.close();
});

test("a product without a variant to sell has no price, never a price of zero", async () => {
  const page = await runFeature(() => useCardPrice({ priceChange: null, prices: { ...prices, maximumPrice: 0, minimumPrice: 0 } }));

  assert.equal(page.now, null);
  await page.close();
});
