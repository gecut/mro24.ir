import assert from "node:assert/strict";
import test from "node:test";

import { cityKey } from "./city-key.util";
import { cityListField } from "./city-list.util";

const { schema, } = cityListField({ label: "شهرها", maxLength: 100, });

test("one city has one key, however its name is typed", () => {
  const keys = ["اسلام‌شهر", "اسلام شهر", "اسلامشهر", " شهر اسلام  شهر "].map(cityKey);

  assert.equal(new Set(keys).size, 1);
  assert.equal(cityKey("كرج"), cityKey("کرج"));
  assert.notEqual(cityKey("ری"), cityKey("کرج"));
});

test("a city whose name starts with the word itself keeps it", () => {
  assert.equal(cityKey("شهرکرد"), "شهرکرد");
});

test("a repeated city is stored once, in its first spelling and place", () => {
  assert.deepEqual(schema.parse(["تهران", "كرج", "اسلام‌شهر", "کرج", "اسلام شهر"]), ["تهران", "کرج", "اسلام‌شهر"]);
});

test("no list and an empty list are allowed, an empty name is not", () => {
  assert.equal(schema.parse(null), null);
  assert.deepEqual(schema.parse([]), []);
  assert.equal(schema.safeParse(["  "]).success, false);
});
