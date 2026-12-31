import assert from "node:assert/strict";
import test from "node:test";

import { verifyVerdict } from "./verify-verdict.util";

const now = Date.parse("2026-12-31T12:00:00.000Z");

async function makeKeyPair() {
  const pair = await crypto.subtle.generateKey({ name: "Ed25519" }, true, ["sign", "verify"]);
  const raw = new Uint8Array(await crypto.subtle.exportKey("raw", pair.publicKey));

  return { pair, publicKeyBase64: Buffer.from(raw).toString("base64") };
}

async function sign(key: CryptoKey, text: string): Promise<string> {
  const signature = await crypto.subtle.sign({ name: "Ed25519" }, key, new TextEncoder().encode(text));

  return Buffer.from(new Uint8Array(signature)).toString("base64");
}

function verdictText(over: Record<string, unknown> = {}): string {
  return JSON.stringify({
    expiresAt: "2027-01-01T00:00:00.000Z",
    issuedAt: "2026-12-31T00:00:00.000Z",
    nonce: "n-1",
    shopId: "mro",
    value: 0,
    ...over,
  });
}

test("verifyVerdict accepts a fresh verdict signed by the matching key", async () => {
  const { pair, publicKeyBase64 } = await makeKeyPair();
  const text = verdictText({ value: 250 });
  const result = await verifyVerdict(text, await sign(pair.privateKey, text), { nonce: "n-1", now, publicKeyBase64, shopId: "mro" });

  assert.deepEqual(result, { ok: true, verdict: { expiresAt: "2027-01-01T00:00:00.000Z", issuedAt: "2026-12-31T00:00:00.000Z", nonce: "n-1", shopId: "mro", value: 250 } });
});

test("verifyVerdict accepts the suspend value -1", async () => {
  const { pair, publicKeyBase64 } = await makeKeyPair();
  const text = verdictText({ value: -1 });
  const result = await verifyVerdict(text, await sign(pair.privateKey, text), { nonce: "n-1", now, publicKeyBase64, shopId: "mro" });

  assert.equal(result.ok && result.verdict.value, -1);
});

test("verifyVerdict rejects a payload that was changed after signing", async () => {
  const { pair, publicKeyBase64 } = await makeKeyPair();
  const signature = await sign(pair.privateKey, verdictText({ value: 0 }));
  const result = await verifyVerdict(verdictText({ value: 5000 }), signature, { nonce: "n-1", now, publicKeyBase64, shopId: "mro" });

  assert.deepEqual(result, { ok: false, reason: "signature" });
});

test("verifyVerdict rejects a signature from another key", async () => {
  const signer = await makeKeyPair();
  const other = await makeKeyPair();
  const text = verdictText();
  const result = await verifyVerdict(text, await sign(signer.pair.privateKey, text), { nonce: "n-1", now, publicKeyBase64: other.publicKeyBase64, shopId: "mro" });

  assert.deepEqual(result, { ok: false, reason: "signature" });
});

test("verifyVerdict rejects a verdict whose expiry has passed", async () => {
  const { pair, publicKeyBase64 } = await makeKeyPair();
  const text = verdictText({ expiresAt: "2026-12-31T11:59:59.000Z" });
  const result = await verifyVerdict(text, await sign(pair.privateKey, text), { nonce: "n-1", now, publicKeyBase64, shopId: "mro" });

  assert.deepEqual(result, { ok: false, reason: "expired" });
});

test("verifyVerdict rejects a verdict issued for another shop", async () => {
  const { pair, publicKeyBase64 } = await makeKeyPair();
  const text = verdictText({ shopId: "someone-else" });
  const result = await verifyVerdict(text, await sign(pair.privateKey, text), { nonce: "n-1", now, publicKeyBase64, shopId: "mro" });

  assert.deepEqual(result, { ok: false, reason: "shop" });
});

test("verifyVerdict rejects a payload that does not match the schema", async () => {
  const { pair, publicKeyBase64 } = await makeKeyPair();
  const text = verdictText({ value: -2 });
  const result = await verifyVerdict(text, await sign(pair.privateKey, text), { nonce: "n-1", now, publicKeyBase64, shopId: "mro" });

  assert.deepEqual(result, { ok: false, reason: "schema" });
});

test("verifyVerdict rejects a signature of the wrong bytes as an invalid signature", async () => {
  const { publicKeyBase64 } = await makeKeyPair();
  const result = await verifyVerdict(verdictText(), "@@not-base64@@", { nonce: "n-1", now, publicKeyBase64, shopId: "mro" });

  assert.deepEqual(result, { ok: false, reason: "signature" });
});

test("verifyVerdict rejects a public key that is not a valid ed25519 key", async () => {
  const { pair } = await makeKeyPair();
  const text = verdictText();
  const result = await verifyVerdict(text, await sign(pair.privateKey, text), { nonce: "n-1", now, publicKeyBase64: "AAAA", shopId: "mro" });

  assert.deepEqual(result, { ok: false, reason: "malformed" });
});

test("verifyVerdict rejects an answer that was signed for an earlier request", async () => {
  const { pair, publicKeyBase64 } = await makeKeyPair();
  const text = verdictText({ nonce: "n-0" });
  const result = await verifyVerdict(text, await sign(pair.privateKey, text), { nonce: "n-1", now, publicKeyBase64, shopId: "mro" });

  assert.deepEqual(result, { ok: false, reason: "nonce" });
});
