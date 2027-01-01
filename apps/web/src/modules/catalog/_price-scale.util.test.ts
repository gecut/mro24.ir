import assert from "node:assert/strict";
import test from "node:test";

import { chosenPrices, priceScale, sliderPrices } from "./_price-scale.util";

const scale = { maximum: 850_000, step: 10_000 };

test("the scale ends at a round price above the most expensive product, and never below 100,000", () => {
  assert.equal(priceScale(812_000).maximum, 850_000);
  assert.equal(priceScale(850_000).maximum, 850_000);
  assert.equal(priceScale(12_000).maximum, 100_000);
  assert.equal(priceScale(0).maximum, 100_000);
});

test("without a price the ends stand at the ends of the scale, and an address beyond it does too", () => {
  assert.deepEqual(sliderPrices({ max: null, min: null }, scale), [0, 850_000]);
  assert.deepEqual(sliderPrices({ max: 300_000, min: 50_000 }, scale), [50_000, 300_000]);
  assert.deepEqual(sliderPrices({ max: 9_000_000, min: 2_000_000 }, scale), [850_000, 850_000]);
});

test("an end of the scale is no limit", () => {
  assert.deepEqual(chosenPrices([0, 850_000], scale), { max: null, min: null });
  assert.deepEqual(chosenPrices([10_000, 840_000], scale), { max: 840_000, min: 10_000 });
});
