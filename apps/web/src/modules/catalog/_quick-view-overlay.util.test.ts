import assert from "node:assert/strict";
import test from "node:test";

import { quickViewOverlay, quickViewTarget } from "./_quick-view-overlay.util";

test("the overlay gives back the product that was pressed, also with a colon in its name", () => {
  const product = { slug: "شیر:کم-چرب", title: "شیر: کم‌چرب ۱ لیتری" };

  assert.deepEqual(quickViewTarget(quickViewOverlay(product)), product);
});

test("another overlay is no quick view", () => {
  assert.equal(quickViewTarget("cart-drawer"), null);
  assert.equal(quickViewTarget(null), null);
});
