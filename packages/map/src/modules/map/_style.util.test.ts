import assert from "node:assert/strict";
import test from "node:test";

import { shopStyle } from "./_style.util";
import base from "./neshan-light.json";

const style = shopStyle(base);

void test("the map asks for base tiles only", () => {
  assert.deepEqual(Object.keys(style.sources), ["composite"]);
  assert.match(JSON.stringify(style.sources), /basemap/u);
  assert.doesNotMatch(JSON.stringify(style), /\/poi\/|\/traffic\//u);
});

void test("every layer stands on a source that is there", () => {
  for (const { id, source } of style.layers) assert.ok(source === undefined || source in style.sources, id);
});

void test("the map is flat: no globe and no height", () => {
  assert.deepEqual(style.projection, { type: "mercator" });
  assert.equal(style.layers.some(({ type }) => type === "fill-extrusion"), false);
  assert.equal(style.layers.find(({ id }) => id === "3D")?.type, "fill");
});

void test("the names of streets and quarters stay", () => {
  const ids = style.layers.map(({ id }) => id);

  for (const id of ["residential label", "primary label", "place-label", "city label", "point-label"]) assert.ok(ids.includes(id), id);
});

void test("the base file is not changed", () => {
  assert.ok("traffic" in base.sources);
});
