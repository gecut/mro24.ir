import type { MapPlace, OpenShopMapOptions } from "@repo/map";

import assert from "node:assert/strict";
import test from "node:test";

import { runFeature } from "@test/run-feature";

import type { AddressPosition } from "./address.schema";

import { useAddressMap } from "./_address-map.feature.client";

const box = {} as HTMLElement;
const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** A map library that keeps what it was asked to do. */
function fakeMap() {
  const commands: string[] = [];
  const opened: OpenShopMapOptions[] = [];
  const load = () => Promise.resolve((options: OpenShopMapOptions) => {
    opened.push(options);

    return {
      fit: () => undefined,
      goTo: ({ lat, lng }: MapPlace) => void commands.push(`go ${lat} ${lng}`),
      remove: () => void commands.push("remove"),
      showPin: () => undefined,
      showRings: () => undefined,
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
  assert.equal(map.opened[0]?.start.zoom, 11);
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
  assert.equal(map.opened[0]?.start.zoom, 16);
  await page.act(() => {
    map.opened[0]?.onReady();
    map.opened[0]?.onMove?.({ lat: 35, lng: 51 });
    map.opened[0]?.onMove?.({ lat: 35.1, lng: 51 });
    map.opened[0]?.onMove?.({ lat: 35.2, lng: 51.2 });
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

test("the own place goes to the map, but one outside the country is refused and not moved to the border", async () => {
  const map = fakeMap();
  const told: string[] = [];
  const page = await runFeature(() => useAddressMap({ key: "test", load: map.load, onPlace: () => undefined, position: null, tell: ({ title }) => void told.push(String(title)) }));

  Object.defineProperty(window, "isSecureContext", { configurable: true, value: true });
  const places = [{ latitude: 48.85, longitude: 2.35 }, { latitude: 35.7, longitude: 51.4 }];

  Object.defineProperty(navigator, "geolocation", {
    configurable: true,
    value: { getCurrentPosition: (found: (place: unknown) => void) => found({ coords: places.shift() }) },
  });
  await page.act(({ mapRef }) => {
    mapRef(box);
  });
  await page.act(() => map.opened[0]?.onReady());
  await page.act(({ findMe }) => findMe());
  assert.deepEqual(map.commands, []);
  assert.equal(told.length, 1);
  await page.act(({ findMe }) => findMe());
  assert.deepEqual(map.commands, ["go 35.7 51.4"]);
  Reflect.deleteProperty(navigator, "geolocation");
  await page.close();
});
