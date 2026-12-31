import assert from "node:assert/strict";
import test from "node:test";

import { signInTarget } from "./_destination.util";

test("after the sign-in the visitor goes where they came from", () => {
  assert.equal(signInTarget("/checkout?step=2"), "/checkout?step=2");
  assert.equal(signInTarget("/authors"), "/authors");
});

test("without a return address, or with one that leads elsewhere, the dashboard opens", () => {
  for (const returnTo of [null, "", "https://evil.example", "//evil.example", "/.//evil.example"]) assert.equal(signInTarget(returnTo), "/profile");
});

test("the sign-in page never returns to itself", () => {
  for (const returnTo of ["/auth", "/auth?return=%2Fshop", "/auth/verify"]) assert.equal(signInTarget(returnTo), "/profile");
});
