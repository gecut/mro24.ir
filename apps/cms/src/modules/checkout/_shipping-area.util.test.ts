import assert from "node:assert/strict";
import test from "node:test";

import { courierAreaRefusal } from "./_shipping-area.util";

const inner = { feeAmount: 40_000, radiusKm: 3, };
const rings = [inner, { feeAmount: 70_000, radiusKm: 7, }];
const point = { originLat: 35.7, originLng: 51.4, };

/** The field that the refusal names, or null. */
function refusedField(method: Parameters<typeof courierAreaRefusal>[0], hasMapKey = true): null | string {
  const refusal = courierAreaRefusal({ active: true, provider: "courier", ...method, }, hasMapKey);

  if (refusal === null) return null;

  return (refusal.data as { errors: { path: string }[] }).errors[0]?.path ?? "no field";
}

test("an active courier names its area: rings around the shop, cities or provinces", () => {
  assert.equal(refusedField({}), "cities");
  assert.equal(refusedField({ cities: ["کرج"], }), null);
  assert.equal(refusedField({ provinces: ["tehran"], }), null);
  assert.equal(refusedField({ courierZones: { ...point, rings, }, }), null);
});

test("half of a ring area is refused, also beside a city list", () => {
  assert.equal(refusedField({ courierZones: { originLat: 35.7, rings, }, }), "courierZones.originLat");
  assert.equal(refusedField({ cities: ["کرج"], courierZones: point, }), "courierZones.rings");
  assert.equal(refusedField({ courierZones: { ...point, rings: [inner, inner], }, }), "courierZones.rings");
});

test("rings wait for the map of the storefront", () => {
  assert.equal(refusedField({ courierZones: { ...point, rings, }, }, false), "courierZones.rings");
});

test("a pickup and a method that is off need no area", () => {
  assert.equal(refusedField({ provider: "pickup", }), null);
  assert.equal(refusedField({ active: false, }), null);
});
