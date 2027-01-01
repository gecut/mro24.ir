import assert from "node:assert/strict";
import test from "node:test";

import { refusal, runFeature } from "@test/run-feature";

import type { ToastMessage } from "@/shared/lib";

import { useInquiryContactForm } from "./contact-form.feature.client";

async function run(answers: Record<string, unknown>, values = {}) {
  const told: ToastMessage[] = [];
  const page = await runFeature(() => useInquiryContactForm((message) => void told.push(message)), { answers });

  await page.act(({ set }) => {
    for (const [field, value] of Object.entries({ fullName: "مریم", message: "سلام", phone: "09123456789", ...values }))
      set(field as "fullName" | "message" | "phone", value as string);
  });

  return { page, told };
}

test("a message reaches the shop without its outer spaces and with a checked phone number, and the form is empty again", async () => {
  const { page, told } = await run({ "POST /inquiries/contact": { inquiryId: 1, received: true } }, { fullName: "مریم ", message: " سلام", phone: "۰۹۱۲۳۴۵۶۷۸۹" });

  assert.equal(page.now.isSent, false);
  await page.act(({ submit }) => submit());

  assert.deepEqual(page.calls, [{ body: { fullName: "مریم", message: "سلام", phone: "09123456789" }, method: "POST", path: "/inquiries/contact" }]);
  assert.deepEqual(told.map(({ tone }) => tone), ["success"]);
  assert.deepEqual(page.now.values, { fullName: "", message: "", phone: "" });
  assert.equal(page.now.isSent, true);
  await page.close();
});

test("without a name, a text or a right phone number nothing is sent, and the visitor hears why", async () => {
  for (const [values, title] of [
    [{ fullName: "  " }, "لطفاً نام و متن پیام خود را وارد کنید."],
    [{ message: "" }, "لطفاً نام و متن پیام خود را وارد کنید."],
    [{ phone: "" }, "شماره همراه را وارد کنید."],
    [{ phone: "091234567890" }, "شماره همراه معتبر نیست."],
  ] as const) {
    const { page, told } = await run({}, values);

    await page.act(({ submit }) => submit());
    assert.deepEqual(told, [{ title, tone: "warning" }]);
    assert.deepEqual(page.calls, []);
    await page.close();
  }
});

test("a refused message says why and stays in the form", async () => {
  const { page, told } = await run({ "POST /inquiries/contact": refusal(429, "TOO_MANY_REQUESTS", "کمی بعد دوباره تلاش کنید.") });

  await page.act(({ submit }) => submit());

  assert.deepEqual(told, [{ description: "کمی بعد دوباره تلاش کنید.", title: "ارسال پیام ناموفق بود", tone: "danger" }]);
  assert.equal(page.now.values.message, "سلام");
  assert.equal(page.now.isPending, false);
  assert.equal(page.now.isSent, false);
  await page.close();
});

test("a second press while the message is on its way sends nothing", async () => {
  let answer: (value: unknown) => void = () => undefined;
  const { page } = await run({ "POST /inquiries/contact": () => new Promise((resolve) => {
    answer = resolve;
  }) });

  await page.act(({ submit }) => submit());
  assert.equal(page.now.isPending, true);
  await page.act(({ submit }) => submit());
  assert.equal(page.calls.length, 1);

  await page.act(() => answer({ inquiryId: 1, received: true }));
  assert.equal(page.now.isPending, false);
  await page.close();
});
