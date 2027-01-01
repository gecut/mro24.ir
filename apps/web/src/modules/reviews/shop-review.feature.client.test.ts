import assert from "node:assert/strict";
import test from "node:test";

import { refusal, runFeature } from "@test/run-feature";

import type { ToastMessage } from "@/shared/lib";

import { useShopReview } from "./shop-review.feature.client";

async function run(answers: Record<string, unknown> = {}) {
  const told: ToastMessage[] = [];

  return { page: await runFeature(() => useShopReview({ tell: (message) => void told.push(message) }), { answers }), told };
}

test("a guest sends a review, the form is empty again and says that staff read it first", async () => {
  const { page, told } = await run({ "POST /reviews": { received: true } });

  await page.act(({ change }) => change({ authorName: " سارا ", body: " همه چیز تازه بود. ", rating: 4 }));
  await page.act(({ submit }) => submit());

  assert.deepEqual(page.calls, [{ body: { authorName: "سارا", body: "همه چیز تازه بود.", rating: 4 }, method: "POST", path: "/reviews" }]);
  assert.deepEqual(page.now.draft, { authorName: "", body: "", city: "", rating: 5 });
  assert.equal(page.now.notice?.text, "نظر شما با موفقیت ثبت شد و پس از بررسی نمایش داده می‌شود.");
  assert.deepEqual(told.map(({ tone }) => tone), ["success"]);
  await page.close();
});

test("a city goes along when there is one", async () => {
  const { page } = await run({ "POST /reviews": { received: true } });

  await page.act(({ change }) => change({ authorName: "سارا", body: "خوب", city: "ساری" }));
  await page.act(({ submit }) => submit());

  assert.deepEqual(page.calls[0]?.body, { authorName: "سارا", body: "خوب", city: "ساری", rating: 5 });
  await page.close();
});

test("without a name or words nothing is sent", async () => {
  const { page, told } = await run();

  await page.act(({ change }) => change({ authorName: "سارا", body: "  " }));
  await page.act(({ submit }) => submit());

  assert.deepEqual(page.calls, []);
  assert.deepEqual([page.now.notice, told], [
    { text: "لطفاً نام و متن نظر خود را وارد کنید.", tone: "warning" },
    [{ title: "لطفاً نام و متن نظر خود را وارد کنید.", tone: "warning" }],
  ]);
  await page.close();
});

test("a review that was refused stays in the form", async () => {
  const { page, told } = await run({ "POST /reviews": refusal(429, "RATE_LIMITED", "کمی بعد دوباره تلاش کنید.") });

  await page.act(({ change }) => change({ authorName: "سارا", body: "خوب" }));
  await page.act(({ submit }) => submit());

  assert.equal(page.now.draft.body, "خوب");
  assert.equal(page.now.isPending, false);
  assert.deepEqual([page.now.notice?.tone, told[0]?.title], ["danger", "ثبت نظر ناموفق بود"]);
  await page.close();
});
