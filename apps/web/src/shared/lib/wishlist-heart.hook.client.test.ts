import assert from "node:assert/strict";
import test from "node:test";

import { refusal, runFeature } from "@test/run-feature";

import type { ToastMessage } from "./notice.types";

import { useWishlistHeart } from "./wishlist-heart.hook.client";

const member = "nexload_sid_set=1";

test("a guest is asked to sign in, and the press then adds the product", async () => {
  let isMember = false;
  const told: ToastMessage[] = [];
  const page = await runFeature(() => useWishlistHeart(31, { tell: (message) => void told.push(message) }), {
    answers: {
      "GET /auth/me": () => (isMember ? { displayName: null, id: 1, phone: "+989120000000", requiresProfileCompletion: false } : refusal(401, "UNAUTHORIZED", "وارد شوید.")),
      "GET /wishlist": [],
      "PUT /wishlist/31": () => (isMember ? { productIds: [31] } : refusal(401, "UNAUTHORIZED", "وارد شوید.")),
    },
  });

  await page.act(({ press }) => press());
  assert.deepEqual(page.gates.map(({ reason }) => reason), ["برای افزودن محصول به فهرست علاقه‌مندی‌ها، لطفاً وارد حساب کاربری خود شوید."]);
  assert.equal(page.now.isWished, false);
  isMember = true;
  document.cookie = member;
  await page.act(() => page.gates[0]?.onSignedIn?.());

  assert.equal(page.now.isWished, true);
  assert.deepEqual(told.map(({ title }) => title), ["ورود به حساب کاربری لازم است", "به فهرست علاقه‌مندی‌ها اضافه شد"]);
  await page.close();
});

test("the heart shows a press before the shop answers, and goes back when it failed", async () => {
  let answer: (value: unknown) => void = () => undefined;
  const told: ToastMessage[] = [];
  const page = await runFeature(() => useWishlistHeart(32, { tell: (message) => void told.push(message) }), {
    answers: {
      "GET /auth/me": { displayName: null, id: 1, phone: "+989120000000", requiresProfileCompletion: false },
      "GET /wishlist": [],
      "PUT /wishlist/32": () => new Promise((resolve) => (answer = resolve)),
    },
    cookie: member,
  });

  await page.act(({ press }) => void press());
  assert.equal(page.now.isWished, true);
  await page.act(() => answer(refusal(503, "SERVICE_UNAVAILABLE", "بعداً تلاش کنید.")));

  assert.equal(page.now.isWished, false);
  assert.deepEqual(told, [{ title: "بعداً تلاش کنید.", tone: "danger" }]);
  await page.close();
});

test("a second press before the first answer is not lost", async () => {
  const answers: Array<(value: unknown) => void> = [];
  const page = await runFeature(() => useWishlistHeart(33, { tell: () => undefined }), {
    answers: {
      "DELETE /wishlist/33": () => new Promise((resolve) => void answers.push(resolve)),
      "GET /auth/me": { displayName: null, id: 1, phone: "+989120000000", requiresProfileCompletion: false },
      "GET /wishlist": [],
      "PUT /wishlist/33": () => new Promise((resolve) => void answers.push(resolve)),
    },
    cookie: member,
  });

  await page.act(({ press }) => void press());
  await page.act(({ press }) => void press());
  assert.equal(page.now.isWished, false);
  await page.act(() => answers[0]?.({ productIds: [33] }));
  assert.equal(page.now.isWished, false);
  await page.act(() => answers[1]?.({ productIds: [] }));

  assert.equal(page.now.isWished, false);
  assert.deepEqual(page.calls.filter(({ path }) => path.startsWith("/wishlist/")).map(({ method }) => method), ["PUT", "DELETE"]);
  await page.close();
});
