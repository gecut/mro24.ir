import assert from "node:assert/strict";
import test from "node:test";

import { matchesFilter, type OrderFilter, type OrderStatus, orderStatusLabels } from "./status.util";

const statuses = Object.keys(orderStatusLabels) as OrderStatus[];
const shown = (filter: OrderFilter) => statuses.filter((status) => matchesFilter(status, filter));

test("every order is either confirmed or not", () => {
  assert.deepEqual(shown("all"), statuses);
  assert.deepEqual(shown("confirmed"), ["paid", "processing", "shipped", "delivered"]);
  assert.deepEqual(shown("unconfirmed"), ["pending-payment", "cancelled", "expired"]);
});

test("the other filters show one status", () => {
  for (const filter of ["pending-payment", "processing", "delivered"] as const) assert.deepEqual(shown(filter), [filter]);
});
