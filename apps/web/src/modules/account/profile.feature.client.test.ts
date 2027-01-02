import assert from "node:assert/strict";
import test from "node:test";

import { refusal, runFeature } from "@test/run-feature";

import { sessionRenewedEvent, type ToastMessage } from "@/shared/lib";

import { useAccountProfile } from "./profile.feature.client";

const user = { displayName: "مریم رضایی", email: null, phone: "+989120000000" };

async function run(answers: Record<string, unknown> = {}, member: Parameters<typeof useAccountProfile>[0]["user"] = user) {
  const told: ToastMessage[] = [];
  const changed: string[] = [];
  const page = await runFeature(() => useAccountProfile({ onPhoneChanged: () => void changed.push("changed"), tell: (message) => void told.push(message), user: member }), { answers });

  return { changed, page, told };
}

test("the name and the email are saved together, and the page of the shop reads them again", async () => {
  const { page, told } = await run({ "PATCH /customers/profile": { customerId: 1, fullName: "مریم رضایی نژاد" } });

  assert.deepEqual(page.now.values, { email: "", fullName: "مریم رضایی", phone: "09120000000" });
  await page.act(({ setEmail, setFullName }) => {
    setFullName(" مریم رضایی نژاد ");
    setEmail("m@example.com");
  });
  await page.act(({ save }) => save());

  assert.deepEqual(page.calls.map(({ body }) => body), [{ email: "m@example.com", firstName: "مریم", lastName: "رضایی نژاد" }]);
  assert.deepEqual([page.now.values.fullName, page.router], ["مریم رضایی نژاد", ["refresh"]]);
  assert.deepEqual(told, [{ title: "اطلاعات پروفایل با موفقیت ذخیره شد", tone: "success" }]);
  await page.close();
});

test("a half name, a wrong email and a wrong number are named, and nothing is sent", async () => {
  const { page, told } = await run({}, { ...user, displayName: null });

  await page.act(({ setFullName }) => setFullName("مریم"));
  await page.act(({ save }) => save());
  await page.act(({ setEmail, setFullName }) => {
    setFullName("مریم رضایی");
    setEmail("m@");
  });
  await page.act(({ save }) => save());
  await page.act(({ setPhone }) => setPhone("۰۹۱۲"));
  await page.act(({ save }) => save());

  assert.deepEqual(told.map(({ title }) => title), ["لطفاً نام و نام خانوادگی خود را کامل وارد کنید.", "لطفاً ایمیل معتبر وارد کنید.", "لطفاً شماره موبایل معتبر وارد کنید."]);
  assert.deepEqual(page.calls, []);
  await page.close();
});

test("a refused save says why and keeps what was written", async () => {
  const { page, told } = await run({ "PATCH /customers/profile": refusal(503, "SERVICE_UNAVAILABLE", "بعداً تلاش کنید.") });

  await page.act(({ setFullName }) => setFullName("مریم احمدی"));
  await page.act(({ save }) => save());

  assert.deepEqual(told, [{ description: "بعداً تلاش کنید.", title: "ذخیره پروفایل ناموفق بود", tone: "danger" }]);
  assert.equal(page.now.values.fullName, "مریم احمدی");
  await page.close();
});

test("a new number opens its own sheet, and counts only when that is done", async () => {
  const { changed, page, told } = await run();
  let heard = 0;

  window.addEventListener(sessionRenewedEvent, () => {
    heard += 1;
  });
  await page.act(({ setPhone }) => setPhone("09121111111"));
  await page.act(({ save }) => save());
  assert.deepEqual([page.now.phoneChange.isOpen, page.now.phoneChange.newPhone, told.length, page.calls.length], [true, "09121111111", 0, 0]);
  await page.act(({ phoneChange }) => phoneChange.done("+989121111111"));

  assert.deepEqual([page.now.phoneChange.isOpen, page.now.values.phone, heard, changed], [false, "09121111111", 1, ["changed"]]);
  assert.equal(told[0]?.title, "شماره موبایل شما تغییر کرد");
  await page.close();
});
