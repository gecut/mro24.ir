import assert from "node:assert/strict";
import test from "node:test";

import { refusal, runFeature } from "@test/run-feature";
import { useState } from "react";

import type { ToastMessage } from "@/shared/lib";

import { useOrderReview } from "./order-review.feature.client";

const saved = { body: "تازه بود", createdAt: "2026-12-31T08:00:00.000Z", id: 9, rating: 4, status: "pending" };

async function run(answers: Record<string, unknown> = {}) {
  const told: ToastMessage[] = [];
  let savedTimes = 0;
  const page = await runFeature(() => {
    const [isOpen, setOpen] = useState(true);

    return {
      form: useOrderReview({
        onOpenChange: setOpen,
        onSaved: () => {
          savedTimes += 1;
        },
        order: { id: 41, number: "MR-41" },
        tell: (message) => void told.push(message),
      }),
      isOpen,
    };
  }, { answers });

  return { page, savedTimes: () => savedTimes, told };
}

test("a review goes to the shop with its order, the form closes and the order is told", async () => {
  const { page, savedTimes, told } = await run({ "POST /orders/41/reviews": saved });

  await page.act(({ form }) => form.setRating(4));
  await page.act(({ form }) => form.setBody(" تازه بود "));
  await page.act(({ form }) => form.submit());

  assert.deepEqual(page.calls, [{ body: { body: "تازه بود", rating: 4 }, method: "POST", path: "/orders/41/reviews" }]);
  assert.deepEqual([page.now.isOpen, page.now.form.body, page.now.form.rating, savedTimes()], [false, "", 5, 1]);
  assert.deepEqual(told, [{ title: "نظر شما برای این سفارش ثبت شد", tone: "success" }]);
  await page.close();
});

test("without words nothing is sent", async () => {
  const { page, told } = await run();

  await page.act(({ form }) => form.submit());

  assert.deepEqual([page.calls, page.now.isOpen, told], [[], true, [{ title: "لطفاً متن نظر خود را بنویسید.", tone: "warning" }]]);
  await page.close();
});

test("a session that ended is renewed, and the form comes back with the words", async () => {
  const { page, savedTimes } = await run({ "POST /orders/41/reviews": refusal(401, "UNAUTHORIZED", "وارد شوید.") });

  await page.act(({ form }) => form.setBody("خوب بود"));
  await page.act(({ form }) => form.submit());
  assert.equal(page.now.isOpen, false);
  assert.deepEqual(page.gates.map(({ reason }) => reason), ["نشست شما منقضی شده است. برای ثبت نظر دوباره وارد شوید."]);
  await page.act(() => page.gates[0]?.onSignedIn?.());

  assert.deepEqual([page.now.isOpen, page.now.form.body, savedTimes()], [true, "خوب بود", 0]);
  await page.close();
});

test("a refusal says why and keeps the form open", async () => {
  const { page, told } = await run({ "POST /orders/41/reviews": refusal(409, "CONFLICT", "برای این سفارش نظر کافی ثبت شده است.") });

  await page.act(({ form }) => form.setBody("خوب بود"));
  await page.act(({ form }) => form.submit());

  assert.deepEqual([page.now.isOpen, page.now.form.body, page.now.form.isPending], [true, "خوب بود", false]);
  assert.equal(told[0]?.title, "ثبت نظر ناموفق بود");
  await page.close();
});
