import assert from "node:assert/strict";
import test from "node:test";

import { cityOptions, listedCity, otherCityId } from "./_delivery-city.util";

const area = { cities: ["اسلام‌شهر", "کرج"], isClosed: true };

test("a name in another spelling is the city of the list", () => {
  assert.equal(listedCity(area, "اسلام شهر"), "اسلام‌شهر");
  assert.equal(listedCity(area, "كرج"), "کرج");
  assert.equal(listedCity(area, "تهران"), null);
  assert.equal(listedCity(area, ""), null);
});

test("another city can be written only while a method delivers everywhere", () => {
  assert.deepEqual(cityOptions(area).map(({ id }) => id), area.cities);
  assert.equal(cityOptions({ ...area, isClosed: false }).at(-1)?.id, otherCityId);
});
