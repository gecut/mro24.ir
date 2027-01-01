import assert from "node:assert/strict";
import test from "node:test";

import { refusal, runFeature } from "@test/run-feature";

import type { ToastMessage } from "@/shared/lib";

import type { ReturnOptions } from "./_api.types";

import { useOrderReturns } from "./returns.feature.client";

const open: ReturnOptions = {
  acceptedReasons: ["defect"],
  conditionText: "",
  deadline: "2027-01-02T20:29:59.999Z",
  items: [{ id: 4, refusal: null, returnableQuantity: 2, title: "کلاه", variantTitle: "آبی" }],
  refusal: null,
};
const endedText = "مهلت بازگرداندن کالاهای این سفارش ۱۲ دی ۱۴۰۵ تمام شد.";

async function run(answers: Record<string, unknown> = {}) {
  const refreshed: string[] = [];
  const told: ToastMessage[] = [];
  const page = await runFeature(
    () => useOrderReturns({ order: { id: 7, returns: [] }, refreshOrder: async () => void refreshed.push("refreshed"), tell: (message) => void told.push(message) }),
    { answers },
  );
  const press = async () => {
    let result: string | undefined;

    await page.act(async ({ open: openForm }) => {
      result = await openForm();
    });

    return result;
  };

  return { page, press, refreshed, told };
}

test("the press reads what can be asked for, and the next one knows it", async () => {
  const { page, press } = await run({ "GET /orders/7/returns/options": open });

  assert.equal(await press(), "form");
  assert.deepEqual(page.now.options, open);
  assert.equal(await press(), "form");
  assert.deepEqual(page.calls.map(({ method, path }) => [method, path]), [["GET", "/orders/7/returns/options"]]);
  assert.equal(page.now.isOpening, false);
  await page.close();
});

test("a time limit that ended is told, and the order is read again", async () => {
  const { page, press, refreshed, told } = await run({ "GET /orders/7/returns/options": { ...open, refusal: "window-ended" } });

  assert.equal(await press(), "refused");
  assert.deepEqual(told, [{ description: endedText, title: "درخواست مرجوعی ممکن نیست", tone: "warning" }]);
  assert.deepEqual(refreshed, ["refreshed"]);
  await page.close();
});

test("a failed reading says why, and the next press tries again", async () => {
  let isDown = true;
  const { page, press, refreshed, told } = await run({
    "GET /orders/7/returns/options": () => (isDown ? refusal(400, "BAD_REQUEST", "بعداً تلاش کنید.") : open),
  });

  assert.equal(await press(), "unread");
  assert.equal(told[0]?.description, "بعداً تلاش کنید.");
  assert.deepEqual(refreshed, []);
  isDown = false;
  assert.equal(await press(), "form");
  await page.close();
});

test("a sent request is told, and the order and the choices are read again", async () => {
  const { page, refreshed, told } = await run({ "GET /orders/7/returns/options": open });

  await page.act(({ formContext }) => formContext.onSent());

  assert.equal(told[0]?.title, "درخواست مرجوعی شما ثبت شد");
  assert.deepEqual([refreshed.length, page.calls.length], [1, 1]);
  await page.close();
});

test("a photo of a request is read from the shop", async () => {
  const { page } = await run();

  assert.match(page.now.photoUrl(31), /^https?:\/\/.+\/returns\/photos\/31$/);
  await page.close();
});
