import assert from "node:assert/strict";
import test from "node:test";

import { isCurrentPage, isPurchasePage } from "./_is-current-page.util";

test("a link is current on its own page and on the pages under it, home only on home", () => {
  assert.equal(isCurrentPage("/", "/"), true);
  assert.equal(isCurrentPage("/shop", "/"), false);
  assert.equal(isCurrentPage("/shop", "/shop"), true);
  assert.equal(isCurrentPage("/shop/c/labani", "/shop"), true);
  assert.equal(isCurrentPage("/shopping", "/shop"), false);
  assert.equal(isCurrentPage(null, "/shop"), false);
});

test("only the cart and the checkout stand without the footer", () => {
  assert.deepEqual(["/cart", "/checkout", "/", "/shop", null].map(isPurchasePage), [true, true, false, false, false]);
});
