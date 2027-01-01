import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";

import { captureLogs } from "@repo/observability/testing";

import { cookieFor, errorBody, mockCms, send } from "../../../test/rpc-harness";

const cms = mockCms("customers.createAddress");
const position = { lat: 35.699_739, lng: 51.338_097, };

beforeEach(() => {
  cms.reset();
  captureLogs("api");
});

test("the address of a point needs a session", async () => {
  assert.equal((await send("POST", "/customers/address-at", { json: position, })).status, 401);
});

test("a shop without a map key answers that it knows no address", async () => {
  const response = await send("POST", "/customers/address-at", { cookie: cookieFor(7_001), json: position, });

  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { located: null, });
});

test("a point that is not on the map of the shop is refused", async () => {
  const response = await send("POST", "/customers/address-at", { cookie: cookieFor(7_002), json: { lat: 91, lng: 51, }, });

  assert.equal(response.status, 400);
});

test("one customer cannot spend the map plan of the shop", async () => {
  const cookie = cookieFor(7_003);

  for (let call = 0; call < 60; call += 1) {
    assert.equal((await send("POST", "/customers/address-at", { cookie, json: position, })).status, 200);
  }
  const response = await send("POST", "/customers/address-at", { cookie, json: position, });

  assert.equal(response.status, 429);
  assert.equal((await errorBody(response)).code, "RATE_LIMITED");
});

test("the point of a new address reaches the CMS and comes back", async () => {
  const address = {
    addressLine: "خیابان آزادی",
    city: "تهران",
    fullAddress: "خیابان آزادی، پلاک 12",
    label: "خانه",
    phone: "+989120000000",
    plaque: "12",
    position,
    postalCode: "1234567890",
    province: "تهران",
    receiverName: "سارا احمدی",
    recipientFirstName: "سارا",
    recipientLastName: "احمدی",
    recipientPhone: "+989120000000",
  };

  cms.stub("customers.createAddress", async () => ({ ...address, id: 5, isDefault: true, }));
  const response = await send("POST", "/customers/addresses", { cookie: cookieFor(7_004), json: address, });

  assert.equal(response.status, 200);
  assert.deepEqual((cms.calls[0]?.input as { position?: unknown }).position, position);
  assert.deepEqual((await response.json() as { position: unknown }).position, position);
});
