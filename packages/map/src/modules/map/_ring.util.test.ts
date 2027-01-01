import assert from "node:assert/strict";
import test from "node:test";

import { haversineKm } from "@repo/schema/checkout/distance";

import { draggedRadius, placeAt, ringEdge, ringShapes } from "./_ring.util";

const shop = { lat: 35.7, lng: 51.4 };

void test("each corner of a ring is as far from the shop as the fee measures it", () => {
  for (const radius of [0.1, 3, 200]) {
    for (const [lng, lat] of ringEdge(shop, radius)) {
      assert.ok(Math.abs(haversineKm(shop, { lat, lng }) - radius) < 1e-6, `${radius} km`);
    }
  }
});

void test("the edge of a ring is closed", () => {
  const edge = ringEdge(shop, 3);

  assert.deepEqual(edge[0], edge.at(-1));
});

void test("the largest ring is drawn first", () => {
  const shapes = ringShapes(shop, [{ id: "near", radiusKm: 2 }, { id: "far", radiusKm: 9 }]);

  assert.deepEqual(shapes.features.map(({ properties }) => properties.id), ["far", "near"]);
});

void test("a dragged handle gives steps of 100 metres inside the bounds of the field", () => {
  assert.equal(draggedRadius(shop, placeAt(shop, 90, 3.14)), 3.1);
  assert.equal(draggedRadius(shop, shop), 0.1);
  assert.equal(draggedRadius(shop, placeAt(shop, 0, 950)), 200);
});
