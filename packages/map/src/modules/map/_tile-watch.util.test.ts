import assert from "node:assert/strict";
import test, { mock } from "node:test";

import { watchTiles } from "./_tile-watch.util";

const lost = new Error("Failed to fetch");
const refused = new Error("Tile request failed: 403 Forbidden");

function watched() {
  const heard: string[] = [];
  const watch = watchTiles<string>({
    onFail: () => void heard.push("fail"),
    onFirst: () => void heard.push("first"),
    retry: (tile) => void heard.push(`again ${tile}`),
  });

  return { heard, watch };
}

void test("the map is open with its first tile, once", () => {
  const { heard, watch } = watched();

  watch.loaded("a");
  watch.loaded("b");
  assert.deepEqual(heard, ["first"]);
});

void test("a tile that the line lost is asked for again, and the map does not fail", () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  const { heard, watch } = watched();

  watch.failed("a", "a", lost);
  assert.deepEqual(heard, []);
  mock.timers.tick(500);
  watch.loaded("a");
  assert.deepEqual(heard, ["again a", "first"]);
  mock.timers.reset();
});

void test("the map fails when its only tile does not come after the last try", () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  const { heard, watch } = watched();

  for (const wait of [500, 1_500, 4_000]) {
    watch.failed("a", "a", lost);
    mock.timers.tick(wait);
  }
  watch.failed("a", "a", lost);
  assert.deepEqual(heard, ["again a", "again a", "again a", "fail"]);
  mock.timers.reset();
});

void test("a refused key fails at once", () => {
  const { heard, watch } = watched();

  watch.failed("a", "a", refused);
  assert.deepEqual(heard, ["fail"]);
});

void test("too many calls mean later, not never", () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  const { heard, watch } = watched();

  watch.failed("a", "a", new Error("Tile request failed: 429 Too Many Requests"));
  mock.timers.tick(500);
  assert.deepEqual(heard, ["again a"]);
  mock.timers.reset();
});

void test("a map that is open never fails, and a closed one asks for nothing", () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  const { heard, watch } = watched();

  watch.loaded("a");
  watch.failed("b", "b", refused);
  watch.failed("c", "c", lost);
  watch.stop();
  mock.timers.tick(10_000);
  assert.deepEqual(heard, ["first"]);
  mock.timers.reset();
});
