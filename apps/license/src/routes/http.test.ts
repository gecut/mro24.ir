import type { SignedVerdict } from "@repo/contracts/license";

import assert from "node:assert/strict";
import { createPublicKey, generateKeyPairSync, verify } from "node:crypto";
import test from "node:test";

import { verdictSchema } from "@repo/contracts/license";

import { openShopStore } from "@/modules/shops";
import { createVerdictSigner } from "@/modules/verdicts";

import { createLicenseHandler } from "./http";

const adminToken = "test-only-admin-token-0000000000000000";
const now = new Date("2027-01-01T12:00:00.000Z");

function startService() {
  const { privateKey, } = generateKeyPairSync("ed25519");
  const signer = createVerdictSigner(privateKey.export({ format: "pem", type: "pkcs8", }).toString());
  const store = openShopStore(":memory:");
  const handler = createLicenseHandler({ adminToken, now: () => now, signer, store, });
  const call = async (method: string, path: string, body?: unknown, token: null | string = adminToken) => {
    const response = await handler(new Request(`http://license.test${path}`, {
      ...(body === undefined ? {} : { body: typeof body === "string" ? body : JSON.stringify(body), }),
      headers: token === null ? {} : { authorization: `Bearer ${token}`, },
      method,
    }));

    return { body: await response.json() as Record<string, unknown>, status: response.status, };
  };
  const addShop = async (name: string) => String((await call("POST", "/admin/shops", { name, })).body.id);

  return { addShop, call, signer, store, };
}

/** The value of an answer, after the check that a shop does with the public key. */
function valueOf(signed: SignedVerdict, publicKeyBase64: string) {
  const key = createPublicKey({
    format: "jwk",
    key: { crv: "Ed25519", kty: "OKP", x: Buffer.from(publicKeyBase64, "base64").toString("base64url"), },
  });

  assert.ok(verify(null, Buffer.from(signed.payload), key, Buffer.from(signed.signature, "base64")));

  return verdictSchema.parse(JSON.parse(signed.payload));
}

test("a shop gets its own state, signed, with its nonce and an end", async () => {
  const { addShop, call, signer, } = startService();
  const shopId = await addShop("فروشگاه یک");
  const other = await addShop("فروشگاه دو");
  const ask = async (id: string) => {
    const { body, status, } = await call("POST", "/verdict", { nonce: "nonce-0001", shopId: id, }, null);

    assert.equal(status, 200);

    return valueOf(body as SignedVerdict, signer.publicKeyBase64);
  };

  assert.deepEqual(await ask(shopId), {
    expiresAt: "2027-01-01T13:00:00.000Z",
    issuedAt: "2027-01-01T12:00:00.000Z",
    nonce: "nonce-0001",
    shopId,
    value: 0,
  });

  await call("POST", `/admin/shops/${shopId}/state`, { reason: "قسط دی پرداخت نشد", state: { delayMs: 1500, status: "slow", }, });
  assert.equal((await ask(shopId)).value, 1500);
  await call("POST", `/admin/shops/${shopId}/state`, { reason: "دو ماه بدون پرداخت", state: { status: "suspended", }, });
  assert.equal((await ask(shopId)).value, -1);
  assert.equal((await ask(other)).value, 0);
  await call("POST", `/admin/shops/${shopId}/state`, { reason: "تسویه شد", state: { status: "active", }, });
  assert.equal((await ask(shopId)).value, 0);
});

test("an unknown shop and a broken question get no signature", async () => {
  const { call, } = startService();

  assert.deepEqual(await call("POST", "/verdict", { nonce: "nonce-0001", shopId: "nobody", }, null), {
    body: { error: "UNKNOWN_SHOP", }, status: 404,
  });
  assert.equal((await call("POST", "/verdict", { shopId: "nobody", }, null)).status, 400);
  assert.equal((await call("POST", "/verdict", "{", null)).status, 400);
  assert.equal((await call("POST", "/verdict", "x".repeat(5000), null)).status, 413);
});

test("every change stays in the history with its reason, and nothing can rewrite it", async () => {
  const { addShop, call, store, } = startService();
  const shopId = await addShop("فروشگاه یک");

  await call("POST", `/admin/shops/${shopId}/state`, { reason: "قسط دی پرداخت نشد", state: { status: "suspended", }, });
  const { body, } = await call("GET", `/admin/shops/${shopId}`);

  assert.deepEqual(body.history, [
    { at: now.toISOString(), reason: "قسط دی پرداخت نشد", state: { status: "suspended", }, },
    { at: now.toISOString(), reason: "فروشگاه تازه", state: { status: "active", }, }
  ]);
  assert.equal((await call("POST", `/admin/shops/${shopId}/state`, { state: { status: "active", }, })).status, 400);
  assert.equal((await call("DELETE", `/admin/shops/${shopId}`)).status, 404);
  assert.deepEqual(store.find(shopId)?.state, { status: "suspended", });
});

test("the admin routes want the token, and refuse a wrong state", async () => {
  const { addShop, call, } = startService();
  const shopId = await addShop("فروشگاه یک");

  for (const token of [null, "", "wrong", `${adminToken}x`]) {
    assert.equal((await call("GET", "/admin/shops", undefined, token)).status, 401);
    assert.equal((await call("POST", `/admin/shops/${shopId}/state`, { reason: "آزمایش", state: { status: "suspended", }, }, token)).status, 401);
  }
  for (const state of [{ status: "slow", }, { delayMs: -1, status: "slow", }, { delayMs: 60_000, status: "slow", }, { status: "off", }]) {
    assert.equal((await call("POST", `/admin/shops/${shopId}/state`, { reason: "آزمایش", state, })).status, 400);
  }
  assert.equal((await call("POST", "/admin/shops", { name: "فروشگاه یک", })).status, 409);
  assert.equal(((await call("GET", "/admin/shops")).body.shops as unknown[]).length, 1);
});

test("the signer takes only an ed25519 key", () => {
  const { privateKey, } = generateKeyPairSync("x25519");

  assert.throws(() => createVerdictSigner(privateKey.export({ format: "pem", type: "pkcs8", }).toString()), /ed25519/u);
});
