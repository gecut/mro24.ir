import assert from "node:assert/strict";
import test from "node:test";

import { dashboardHref, readDashboardAddress } from "./dashboard-address.util";

const read = (query: string) => readDashboardAddress(new URLSearchParams(query));

test("a link opens a tab, and an order in the tab of the orders", () => {
  assert.deepEqual(read(""), { order: null, tab: "overview" });
  assert.deepEqual(read("tab=addresses"), { order: null, tab: "addresses" });
  assert.deepEqual(read("tab=orders&order=12"), { order: "12", tab: "orders" });
});

test("an unknown tab is the overview, and an order that is no number is left out", () => {
  assert.deepEqual(read("tab=secret&order=12"), { order: null, tab: "overview" });
  assert.deepEqual(read("tab=orders&order=../x"), { order: null, tab: "orders" });
});

test("what an address says is what its link says", () => {
  for (const href of ["/profile", "/profile?tab=wishlist", "/profile?tab=orders&order=12"]) assert.equal(dashboardHref(read(href.split("?")[1] ?? "")), href);
});
