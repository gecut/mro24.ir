import assert from "node:assert/strict";
import test from "node:test";

import { refusal, runFeature } from "@test/run-feature";

import { signedOutEvent, type ToastMessage } from "@/shared/lib";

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

test("every press asks what can go back, so options that ended meanwhile open no form", async () => {
  let answer = open;
  const { page, press, refreshed, told } = await run({ "GET /orders/7/returns/options": () => answer });

  assert.equal(await press(), "form");
  assert.deepEqual(page.now.options, open);
  answer = { ...open, refusal: "window-ended" };
  assert.equal(await press(), "refused");

  assert.deepEqual(page.calls.map(({ method, path }) => [method, path]), [["GET", "/orders/7/returns/options"], ["GET", "/orders/7/returns/options"]]);
  assert.deepEqual([told.map(({ title }) => title), refreshed.length, page.now.isOpening], [["درخواست مرجوعی ممکن نیست"], 1, false]);
  await page.close();
});

test("a press while the options are on their way sends nothing more", async () => {
  let send: (value: unknown) => void = () => {};
  const answer = new Promise((resolve) => {
    send = resolve;
  });
  const { page, press } = await run({ "GET /orders/7/returns/options": () => answer });
  let first: Promise<string> | undefined;

  await page.act(({ open: openForm }) => {
    first = openForm();
  });

  assert.equal(page.now.isOpening, true);
  assert.equal(await press(), "unread");
  await page.act(() => send(open));

  assert.deepEqual([await first, page.calls.length, page.now.isOpening], ["form", 1, false]);
  await page.close();
});

test("choices that cannot be read again after a request are not kept", async () => {
  let isDown = false;
  const { page, press } = await run({ "GET /orders/7/returns/options": () => (isDown ? refusal(400, "BAD_REQUEST", "بعداً تلاش کنید.") : open) });

  await press();
  isDown = true;
  await page.act(({ formContext }) => formContext.onSent());

  assert.equal(page.now.options, null);
  await page.close();
});

test("the choices of the person before are gone after a sign-out", async () => {
  const { page, press } = await run({ "GET /orders/7/returns/options": open });

  await press();
  await page.act(() => void window.dispatchEvent(new Event(signedOutEvent)));

  assert.equal(page.now.options, null);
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
