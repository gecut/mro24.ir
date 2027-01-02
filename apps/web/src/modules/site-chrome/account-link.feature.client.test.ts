import assert from "node:assert/strict";
import test from "node:test";

import { runFeature } from "@test/run-feature";

import { useSiteChromeAccountLink } from "./account-link.feature.client";

test("a member goes to the dashboard at once, without a call", async () => {
  const page = await runFeature(() => useSiteChromeAccountLink("دلیل"), { cookie: "nexload_sid_set=1" });

  await page.act(({ follow }) => follow());

  assert.deepEqual(page.router, ["push /profile"]);
  assert.deepEqual(page.gates, []);
  assert.deepEqual(page.calls, []);
  await page.close();
});

test("a guest reads why and lands on the dashboard after the sign-in", async () => {
  const page = await runFeature(() => useSiteChromeAccountLink("دلیل"));

  await page.act(({ follow }) => follow());

  assert.deepEqual(page.router, []);
  assert.deepEqual(page.gates, [{ goTo: "/profile", reason: "دلیل" }]);
  await page.close();
});

test("a guest who only wants to sign in stays on the page", async () => {
  const page = await runFeature(() => useSiteChromeAccountLink());

  await page.act(({ follow }) => follow());

  assert.deepEqual(page.router, []);
  assert.equal(page.gates.length, 1);
  assert.equal(page.gates[0]?.goTo, undefined);
  await page.close();
});

test("a press opens the sign-in for a guest and not for a member", async () => {
  for (const { cookie, expected } of [{ cookie: "", expected: true }, { cookie: "nexload_sid_set=1", expected: false }]) {
    const page = await runFeature(() => useSiteChromeAccountLink(), { cookie });
    let answer: boolean | undefined;

    await page.act(({ needsSignIn }) => {
      answer = needsSignIn();
    });

    assert.equal(answer, expected);
    await page.close();
  }
});
