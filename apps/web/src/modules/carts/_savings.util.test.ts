import assert from "node:assert/strict";
import test from "node:test";

import { cartAmounts } from "./_savings.util";

test("the normal price is what is paid and what every line saves", () => {
  assert.deepEqual(cartAmounts({ items: [{ savingsAmount: 400 }, { savingsAmount: 0 }, { savingsAmount: 100 }], subtotal: 2_000 }), {
    normal: 2_500,
    payable: 2_000,
    saved: 500,
  });
});

test("an empty cart costs nothing", () => {
  assert.deepEqual(cartAmounts({ items: [], subtotal: 0 }), { normal: 0, payable: 0, saved: 0 });
});
