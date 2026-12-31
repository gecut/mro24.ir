import assert from "node:assert/strict";
import test from "node:test";

import { runFeature } from "@test/run-feature";

import type { NeshanMapOptions } from "./_neshan-map.adapter.client";
import type { AddressPosition } from "./address.schema";

import { useAddressMap } from "./_address-map.feature.client";

const box = {} as HTMLElement;
const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** A map library that keeps what it was asked to do. */
function fakeMap() {
  const commands: string[] = [];
  const opened: NeshanMapOptions[] = [];
  const load = () => Promise.resolve((options: NeshanMapOptions) => {
    opened.push(options);

    return {
      goTo: ({ lat, lng }: AddressPosition) => void commands.push(`go ${lat} ${lng}`),
      remove: () => void commands.push("remove"),
      zoomIn: () => void commands.push("in"),
      zoomOut: () => void commands.push("out"),
    };
  });

  return { commands, load, opened };
}

async function run(position: AddressPosition | null, load: ReturnType<typeof fakeMap>["load"]) {
  const placed: AddressPosition[] = [];
  const page = await runFeature(() => useAddressMap({ key: "test", load, onPlace: (next) => void placed.push(next), position, tell: () => undefined }));

  return { page, placed };
}

test("the library loads when the map has its box, and a map that opened places nothing by itself", async () => {
  const map = fakeMap();
  const { page, placed } = await run(null, map.load);

  assert.equal(map.opened.length, 0);
  await page.act(({ mapRef }) => {
    mapRef(box);
  });
  assert.equal(page.now.status, "loading");
  assert.equal(map.opened[0]?.start.isExact, false);
  await page.act(() => map.opened[0]?.onReady());
  assert.equal(page.now.status, "ready");
  assert.deepEqual(placed, []);
  await page.close();
});

test("a moved map places its middle once, after it rests", async () => {
  const map = fakeMap();
  const { page, placed } = await run({ lat: 35, lng: 51 }, map.load);

  await page.act(({ mapRef }) => {
    mapRef(box);
  });
  assert.equal(map.opened[0]?.start.isExact, true);
  await page.act(() => {
    map.opened[0]?.onReady();
    map.opened[0]?.onMove({ lat: 35, lng: 51 });
    map.opened[0]?.onMove({ lat: 35.1, lng: 51 });
    map.opened[0]?.onMove({ lat: 35.2, lng: 51.2 });
  });
  await pause(500);

  assert.deepEqual(placed, [{ lat: 35.2, lng: 51.2 }]);
  assert.deepEqual(page.now.middle, { lat: 35.2, lng: 51.2 });
  await page.close();
  assert.deepEqual(map.commands, ["remove"]);
});

test("a map that does not open gives way to the written address", async () => {
  const { page, placed } = await run(null, () => Promise.reject(new Error("offline")));

  await page.act(({ mapRef }) => {
    mapRef(box);
  });

  assert.equal(page.now.status, "failed");
  assert.deepEqual(placed, []);
  await page.close();
});

test("a refused key fails the map before it stands", async () => {
  const map = fakeMap();
  const { page } = await run(null, map.load);

  await page.act(({ mapRef }) => {
    mapRef(box);
  });
  await page.act(() => map.opened[0]?.onFail(new Error("401")));

  assert.equal(page.now.status, "failed");
  await page.close();
});
