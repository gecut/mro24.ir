import assert from "node:assert/strict";
import test from "node:test";

import { apiContract } from "@repo/contracts/api";

import { noteMaxLength, noteOf } from "./_note.util";

test("the longest note is the longest one that the shop takes", () => {
  const { inputSchema } = apiContract.checkout.placeOrder["~orpc"];
  const order = { addressId: 1, expectedTotal: 1_000, idempotencyKey: "11111111-1111-4111-8111-111111111111", shippingMethodId: 2 };
  const isAccepted = (length: number) => inputSchema?.safeParse({ ...order, ...noteOf("ن".repeat(length)) }).success;

  assert.equal(isAccepted(noteMaxLength), true);
  assert.equal(isAccepted(noteMaxLength + 1), false);
});

test("a note of spaces is no note", () => {
  assert.deepEqual(noteOf("  \n "), {});
  assert.deepEqual(noteOf(" زنگ نزنید. "), { note: "زنگ نزنید." });
});
