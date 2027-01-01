import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";

import { captureLogs } from "@repo/observability/testing";

import { locateAddress } from "./_neshan.adapter";

const point = { lat: 35.699_739, lng: 51.338_097, };
const apiKey = "service.test-key";
let logs: ReturnType<typeof captureLogs>;

beforeEach(() => { logs = captureLogs("api", "trace"); });
afterEach(() => { logs.restore(); });

const answering = (body: unknown, status = 200) => async () => Response.json(body, { status, });
const known = {
  city: "تهران",
  formatted_address: "تهران، طرشت، خیابان آزادی",
  state: "استان تهران",
  status: "OK",
};

test("the key goes in a header, the point in the address, and the street comes without province and city", async () => {
  const calls: { init?: RequestInit; url: URL }[] = [];
  const located = await locateAddress(point, {
    apiKey,
    fetch: async (url, init) => {
      calls.push({ init, url, });

      return Response.json(known);
    },
  });

  assert.deepEqual(located, { addressLine: "طرشت، خیابان آزادی", city: "تهران", province: "تهران", });
  const [call] = calls;

  assert.ok(call);
  assert.equal(call.url.href, "https://api.neshan.org/v5/reverse?lat=35.699739&lng=51.338097");
  assert.equal(new Headers(call.init?.headers).get("Api-Key"), apiKey);
  assert.deepEqual(logs.records(), []);
});

test("a point outside a city has no city, and an unknown province is none", async () => {
  const fetch = answering({ ...known, city: null, formatted_address: "جاده چالوس", state: "ناکجا", });

  assert.deepEqual(await locateAddress(point, { apiKey, fetch, }), { addressLine: "جاده چالوس", city: null, province: null, });
});

test("without a key nothing is asked", async () => {
  const fetch = async () => { throw new Error("must not be called"); };

  assert.equal(await locateAddress(point, { apiKey: "", fetch, }), null);
  assert.deepEqual(logs.records(), []);
});

const failures = {
  "a broken connection": async () => { throw new Error(`refused ${point.lat} ${apiKey}`); },
  "a refused key": answering({ message: `bad key ${apiKey}`, }, 480),
  "an answer without an address": answering({ status: "OK", }),
  "an error in the answer": answering({ ...known, status: "ERROR", }),
};

for (const [name, fetch] of Object.entries(failures)) {
  test(`${name} gives no address and one warning without the point or the key`, async () => {
    assert.equal(await locateAddress(point, { apiKey, fetch, }), null);
    assert.deepEqual(logs.records().map(({ level }) => level), ["warn"]);
    for (const secret of [String(point.lat), String(point.lng), apiKey]) assert.equal(logs.lines.join("").includes(secret), false);
  });
}
