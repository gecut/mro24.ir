import assert from "node:assert/strict";
import test from "node:test";

import { refusal, runFeature } from "@test/run-feature";

import type { ToastMessage } from "@/shared/lib";

import { signedOutEvent } from "@/shared/lib";

import { useSignOut } from "./sign-out.feature.client";

async function leave(answer: unknown, url?: string) {
  const told: ToastMessage[] = [];
  const page = await runFeature(() => useSignOut((message) => void told.push(message)), {
    answers: { "POST /auth/sign-out": answer }, cookie: "nexload_sid_set=1", url,
  });
  let heard = 0;

  window.addEventListener(signedOutEvent, () => {
    heard += 1;
  });
  await page.act(({ signOut }) => signOut());
  await page.close();

  return { heard, router: page.router, tones: told.map(({ tone }) => tone) };
}

test("a member leaves and stays on the page of the shop", async () => {
  assert.deepEqual(await leave({ success: true }, "https://shop.test/shop"), { heard: 1, router: [], tones: ["info"] });
});

test("a page of the account gives way to the home page", async () => {
  assert.deepEqual(await leave({ success: true }, "https://shop.test/profile"), { heard: 1, router: ["replace /"], tones: ["info"] });
});

test("a session that had ended counts as left", async () => {
  assert.deepEqual((await leave(refusal(401, "UNAUTHORIZED", "وارد شوید."))).tones, ["info"]);
});

test("after a failure the visitor is still a member and hears of it", async () => {
  assert.deepEqual(await leave(refusal(500, "INTERNAL_SERVER_ERROR", "خطا")), { heard: 0, router: [], tones: ["danger"] });
});
