import assert from "node:assert/strict";
import test from "node:test";

import { toAddressData } from "./_address-input.mapper";

test("a new point is stored, null takes it off, and a change without the field leaves it", () => {
  assert.deepEqual(toAddressData({ position: { lat: 35.6, lng: 51.4 } }), { lat: 35.6, lng: 51.4 });
  assert.deepEqual(toAddressData({ position: null }), { lat: null, lng: null });
  assert.deepEqual(toAddressData({ city: "تهران، ونک" }), { city: "تهران، ونک" });
});
