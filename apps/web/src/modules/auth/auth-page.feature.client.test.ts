import assert from "node:assert/strict";
import test from "node:test";

import { keptPage, runFeature } from "@test/run-feature";

import { useAuthPage } from "./auth-page.feature.client";

const member = { displayName: "نام", email: null, firstName: "نام", hasPassword: false, id: 1, lastName: "نام", phone: "+989121234567", requiresProfileCompletion: false };

test("a guest stays on the page and goes to the return address after the sign-in", async () => {
  const page = await runFeature(() => useAuthPage(), { url: "http://localhost:3000/auth?return=%2Fcheckout" });

  assert.equal(page.now.isMember, false);
  assert.deepEqual(page.router, []);
  await page.act(({ goOn }) => goOn());

  assert.deepEqual(page.router, ["refresh", "replace /checkout"]);
  await page.close();
});

test("a visitor who arrives signed in goes on at once", async () => {
  const page = await runFeature(() => useAuthPage(), {
    answers: { "GET /auth/me": member },
    cookie: "nexload_sid_set=1",
    url: "http://localhost:3000/auth",
  });

  assert.equal(page.now.isMember, true);
  assert.deepEqual(page.router, ["refresh", "replace /profile"]);
  await page.close();
});

test("an unsafe return address opens the dashboard", async () => {
  const page = await runFeature(() => useAuthPage(), { url: "http://localhost:3000/auth?return=%2F%2Fevil.example" });

  await page.act(({ goOn }) => goOn());

  assert.deepEqual(page.router, ["refresh", "replace /profile"]);
  await page.close();
});

test("a visitor who left the page is not moved when the answer comes", async () => {
  const { hide, Kept } = keptPage();
  const page = await runFeature(() => useAuthPage(), { url: "http://localhost:3000/auth", within: Kept });
  const { goOn } = page.now;

  await page.act(() => hide());
  await page.act(() => goOn());

  assert.deepEqual(page.router, []);
  await page.close();
});
