import assert from "node:assert/strict";
import test from "node:test";

import type { Order } from "../../generated/payload-types";

import { orderAddressSnapshot } from "./address-snapshot.util";

const address = { addressLine: "خیابان آزادی", city: "تهران", recipientPhone: "+989121234567" } as Order["shippingAddressSnapshot"];

test("an order that is sent keeps its address, also one from before the map", () => {
  assert.deepEqual(orderAddressSnapshot({ shippingAddressSnapshot: address }), address);
});

test("a pickup has none, whether the group is missing or read back empty", () => {
  assert.equal(orderAddressSnapshot({ shippingAddressSnapshot: null }), null);
  assert.equal(orderAddressSnapshot({}), null);
  assert.equal(orderAddressSnapshot({ shippingAddressSnapshot: { recipientPhone: null } as Order["shippingAddressSnapshot"] }), null);
});
