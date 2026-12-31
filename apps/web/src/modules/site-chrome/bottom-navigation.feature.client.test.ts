import assert from "node:assert/strict";
import test from "node:test";

import { placeOf } from "./bottom-navigation.feature.client";

test("every page belongs to at most one place of the bar", () => {
  const places = Object.fromEntries(["/", "/shop", "/shop/c/labaniat", "/cart", "/checkout", "/profile/orders", "/blogs", "/shopping"].map((path) => [path, placeOf(path)]));

  assert.deepEqual(places, {
    "/": "home",
    "/blogs": null,
    "/cart": "cart",
    "/checkout": "cart",
    "/profile/orders": "account",
    "/shop": "shop",
    "/shop/c/labaniat": "shop",
    "/shopping": null,
  });
  assert.equal(placeOf(null), null);
});
