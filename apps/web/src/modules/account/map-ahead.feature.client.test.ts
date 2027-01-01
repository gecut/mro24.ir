import assert from "node:assert/strict";
import test from "node:test";

import { runFeature } from "@test/run-feature";

import { useMapAhead } from "./map-ahead.feature.client";

async function loadsWhen(isNear: boolean): Promise<number> {
  let loads = 0;
  const load = () => void (loads += 1);
  const page = await runFeature(() => useMapAhead(isNear, load));

  await page.close();

  return loads;
}

test("the map library comes ahead where the map is near", async () => {
  assert.equal(await loadsWhen(true), 1);
});

test("a page without a map near loads no library", async () => {
  assert.equal(await loadsWhen(false), 0);
});
