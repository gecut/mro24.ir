import assert from "node:assert/strict";
import test from "node:test";

import { mapPosition } from "./map-position.util";

test("an address has a point only with both numbers", () => {
  assert.deepEqual(mapPosition({ lat: 35.7, lng: 51.4 }), { lat: 35.7, lng: 51.4 });
  for (const stored of [{}, { lat: null, lng: null }, { lat: 35.7, lng: null }, { lng: 51.4 }]) {
    assert.equal(mapPosition(stored), null);
  }
});
