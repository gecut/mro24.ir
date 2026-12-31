import assert from "node:assert/strict";
import test from "node:test";

import { haversineKm } from "./distance.util";

test("haversineKm is zero for the same point", () => {
  assert.equal(haversineKm({ lat: 35.7, lng: 51.4 }, { lat: 35.7, lng: 51.4 }), 0);
});

test("haversineKm measures a degree of latitude as about 111 km", () => {
  const km = haversineKm({ lat: 35.7, lng: 51.4 }, { lat: 36.7, lng: 51.4 });

  assert.ok(Math.abs(km - 111.2) < 0.5, `expected ~111.2, got ${km}`);
});

test("haversineKm shrinks a degree of longitude by the cosine of the latitude", () => {
  // At latitude 35.7°, one degree of longitude is about 111.2 * cos(35.7°) ≈ 90.3 km.
  const km = haversineKm({ lat: 35.7, lng: 51.4 }, { lat: 35.7, lng: 52.4 });

  assert.ok(Math.abs(km - 90.3) < 0.6, `expected ~90.3, got ${km}`);
});

test("haversineKm measures a short hop of a hundredth of a degree in latitude as about 1.1 km", () => {
  const km = haversineKm({ lat: 35.7, lng: 51.4 }, { lat: 35.71, lng: 51.4 });

  assert.ok(Math.abs(km - 1.112) < 0.02, `expected ~1.112, got ${km}`);
});
