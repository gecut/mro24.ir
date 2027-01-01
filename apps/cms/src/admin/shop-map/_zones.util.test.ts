import assert from "node:assert/strict";
import test from "node:test";

import { zonesHint, zonesOf } from "./_zones.util";

const shop = { "courierZones.originLat": { value: 35.7 }, "courierZones.originLng": { value: 51.4 } };

void test("the shop and its rings come from the form, each ring with the path of its radius", () => {
  assert.deepEqual(
    zonesOf({
      ...shop,
      "courierZones.rings": { rows: [{}, {}] },
      "courierZones.rings.0.radiusKm": { value: 3 },
      "courierZones.rings.1.radiusKm": { value: 7.5 },
    }),
    {
      origin: { lat: 35.7, lng: 51.4 },
      rings: [{ id: "courierZones.rings.0.radiusKm", radiusKm: 3 }, { id: "courierZones.rings.1.radiusKm", radiusKm: 7.5 }],
    },
  );
});

void test("one missing or wrong number means no shop on the map", () => {
  for (const value of [null, undefined, "", "35.7", 0, 91, Number.NaN]) {
    assert.equal(zonesOf({ ...shop, "courierZones.originLat": { value } }).origin, null, String(value));
  }
});

void test("a new ring without a radius and a radius out of bounds are not drawn", () => {
  const fields = {
    ...shop,
    "courierZones.rings": { rows: [{}, {}, {}] },
    "courierZones.rings.0.radiusKm": {},
    "courierZones.rings.1.radiusKm": { value: 9000 },
    "courierZones.rings.2.radiusKm": { value: 5 },
  };

  assert.deepEqual(zonesOf(fields).rings, [{ id: "courierZones.rings.2.radiusKm", radiusKm: 5 }]);
});

void test("an empty form has nothing to draw, and the hint asks for the shop", () => {
  const zones = zonesOf({});

  assert.deepEqual(zones, { origin: null, rings: [] });
  assert.match(zonesHint(zones), /لمس کنید/u);
});
