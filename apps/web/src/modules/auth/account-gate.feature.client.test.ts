import assert from "node:assert/strict";
import test from "node:test";

import { runFeature } from "@test/run-feature";

import { useAccountGateRequest } from "./account-gate.feature.client";

const run = () => runFeature(() => useAccountGateRequest());

test("the gate opens with the reason of the press and goes on with that press after the sign-in", async () => {
  const done: string[] = [];
  const page = await run();

  assert.equal(page.now.isOpen, false);
  assert.equal(page.now.reason, undefined);
  await page.act(({ open }) => open({ onSignedIn: () => void done.push("wish"), reason: "wishlist" }));
  assert.equal(page.now.isOpen, true);
  assert.equal(page.now.reason, "wishlist");
  assert.deepEqual(done, []);
  await page.act(({ signedIn }) => signedIn());

  assert.equal(page.now.isOpen, false);
  assert.deepEqual(done, ["wish"]);
  await page.close();
});

test("a visitor who closes the gate has done nothing, and the text stays while the gate closes", async () => {
  const done: string[] = [];
  const page = await run();

  await page.act(({ open }) => open({ onSignedIn: () => void done.push("review"), reason: "review" }));
  await page.act(({ close }) => close());

  assert.equal(page.now.isOpen, false);
  assert.equal(page.now.reason, "review");
  assert.deepEqual(done, []);
  await page.close();
});

test("the next press replaces the one that was given up", async () => {
  const done: string[] = [];
  const page = await run();

  await page.act(({ open }) => open({ onSignedIn: () => void done.push("review"), reason: "review" }));
  await page.act(({ close }) => close());
  await page.act(({ open }) => open({ onSignedIn: () => void done.push("checkout"), reason: "checkout" }));
  assert.equal(page.now.reason, "checkout");
  await page.act(({ signedIn }) => signedIn());

  assert.deepEqual(done, ["checkout"]);
  await page.close();
});

test("without a press to go on with, the wanted page opens and an unsafe one does not", async () => {
  const page = await run();

  await page.act(({ open }) => open({ goTo: "/profile?tab=orders" }));
  await page.act(({ signedIn }) => signedIn());
  await page.act(({ open }) => open({ goTo: "//evil.example" }));
  await page.act(({ signedIn }) => signedIn());

  assert.deepEqual(page.router, ["refresh", "push /profile?tab=orders", "refresh", "push /profile"]);
  await page.close();
});

test("a gate that was opened by itself leaves the visitor where they are", async () => {
  const page = await run();

  await page.act(({ open }) => open());
  await page.act(({ signedIn }) => signedIn());

  assert.equal(page.now.isOpen, false);
  assert.deepEqual(page.router, []);
  await page.close();
});

test("a sign-in that ends after the gate was closed runs nothing", async () => {
  const done: string[] = [];
  const page = await run();

  await page.act(({ open }) => open({ onSignedIn: () => void done.push("review"), reason: "review" }));
  // The answer of the shop comes back to the form of before.
  const { signedIn } = page.now;

  await page.act(({ close }) => close());
  await page.act(() => signedIn());

  assert.deepEqual(done, []);
  await page.close();
});

test("a sign-in that ends after the gate was opened for something else runs only that, once", async () => {
  const done: string[] = [];
  const page = await run();

  await page.act(({ open }) => open({ onSignedIn: () => void done.push("review"), reason: "review" }));
  const { signedIn } = page.now;

  await page.act(({ close }) => close());
  await page.act(({ open }) => open({ onSignedIn: () => void done.push("checkout"), reason: "checkout" }));
  await page.act(() => signedIn());
  assert.equal(page.now.isOpen, false);
  await page.act(({ signedIn: again }) => again());

  assert.deepEqual(done, ["checkout"]);
  await page.close();
});
