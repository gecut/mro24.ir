import assert from "node:assert/strict";
import test from "node:test";

import type { Address } from "../../generated/payload-types";

import { toAddress } from "./address.mapper";

const address: Address = {
  addressLine: "خیابان آزادی",
  city: "ری",
  createdAt: "2026-12-01T10:00:00.000Z",
  customer: 1,
  id: 1,
  updatedAt: "2026-12-01T10:00:00.000Z",
};

test("an address from before the map has no point, and one with a point gives it", () => {
  assert.equal(toAddress(address).position, null);
  assert.deepEqual(toAddress({ ...address, lat: 35.6, lng: 51.4 }).position, { lat: 35.6, lng: 51.4 });
});

test("an address without a name of its own and without a default mark says so", () => {
  assert.deepEqual(toAddress(address), {
    addressLine: "خیابان آزادی",
    city: "ری",
    id: 1,
    isDefault: false,
    label: null,
    position: null,
  });
});
