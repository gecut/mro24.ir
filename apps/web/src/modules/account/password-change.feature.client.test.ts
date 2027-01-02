import assert from "node:assert/strict";
import test from "node:test";

import { refusal, runFeature } from "@test/run-feature";

import { sessionRenewedEvent, type ToastMessage } from "@/shared/lib";

import { useIdentityCode } from "./_identity-code.feature.client";
import { useAccountPasswordChange } from "./password-change.feature.client";

const sent = { expiresAt: "2026-12-30T08:02:00.000Z" };

async function run({ answers = {}, hasPassword }: { answers?: Record<string, unknown>; hasPassword: boolean }) {
  const told: ToastMessage[] = [];
  const page = await runFeature(() => useAccountPasswordChange({ hasPassword, identity: useIdentityCode(), tell: (message) => void told.push(message) }), { answers });

  return { page, told };
}
const requests = (calls: Array<{ body: unknown; path: string }>) => calls.map(({ body, path }) => [path, body]);

test("a member changes the password with the old one", async () => {
  const { page, told } = await run({ answers: { "POST /auth/password/change": { success: true } }, hasPassword: true });
  let heard = 0;

  window.addEventListener(sessionRenewedEvent, () => {
    heard += 1;
  });
  await page.act(({ setCurrentPassword, setNewPassword }) => {
    setCurrentPassword("old password");
    setNewPassword("new password");
  });
  await page.act(({ save }) => save());

  assert.deepEqual(requests(page.calls), [["/auth/password/change", { newPassword: "new password", proof: { kind: "password", password: "old password" } }]]);
  assert.deepEqual([page.now.currentPassword, page.now.newPassword, heard, told[0]?.title], ["", "", 1, "رمز عبور حساب کاربری ذخیره شد"]);
  await page.close();
});

test("a short new password and a missing old one are named, and nothing is sent", async () => {
  const { page, told } = await run({ hasPassword: true });

  await page.act(({ setNewPassword }) => setNewPassword("short"));
  await page.act(({ save }) => save());
  await page.act(({ setNewPassword }) => setNewPassword("long enough"));
  await page.act(({ save }) => save());

  assert.deepEqual(told.map(({ title, tone }) => [title, tone]), [["رمز تازه باید دست‌کم ۸ نویسه باشد.", "warning"], ["رمز فعلی را وارد کنید.", "warning"]]);
  assert.deepEqual(page.calls, []);
  await page.close();
});

test("a wrong old password says so and keeps what was written", async () => {
  const { page, told } = await run({ answers: { "POST /auth/password/change": refusal(400, "WRONG_PROOF", "خطا") }, hasPassword: true });

  await page.act(({ setCurrentPassword, setNewPassword }) => {
    setCurrentPassword("not the one");
    setNewPassword("new password");
  });
  await page.act(({ save }) => save());

  assert.deepEqual(told, [{ description: "رمز فعلی درست نیست.", title: "ذخیره رمز عبور ناموفق بود", tone: "danger" }]);
  assert.equal(page.now.newPassword, "new password");
  await page.close();
});

test("the first password needs a code, and the complete code sends itself", async () => {
  const { page } = await run({ answers: { "POST /auth/identity/code": sent, "POST /auth/password/change": { success: true } }, hasPassword: false });

  await page.act(({ setNewPassword }) => setNewPassword("new password"));
  await page.act(({ save }) => save());
  assert.deepEqual([page.now.codeStep.isOpen, page.now.codeStep.secondsLeft], [true, 60]);
  await page.act(({ codeStep }) => codeStep.type("۶۵۴۳۲۱"));

  assert.deepEqual(requests(page.calls).at(-1), ["/auth/password/change", { newPassword: "new password", proof: { code: "654321", kind: "code" } }]);
  assert.deepEqual([page.now.codeStep.isOpen, page.now.hasPassword], [false, true]);
  await page.close();
});

test("a wrong code empties the field and says so in the sheet", async () => {
  const { page } = await run({ answers: { "POST /auth/identity/code": sent, "POST /auth/password/change": refusal(400, "WRONG_PROOF", "خطا") }, hasPassword: false });

  await page.act(({ setNewPassword }) => setNewPassword("new password"));
  await page.act(({ save }) => save());
  await page.act(({ codeStep }) => codeStep.type("111111"));

  assert.deepEqual([page.now.codeStep.isOpen, page.now.codeStep.code, page.now.codeStep.error], [true, "", "کد درست نیست یا زمان آن تمام شده است."]);
  await page.close();
});

test("a code that was not sent opens no sheet", async () => {
  const { page, told } = await run({ answers: { "POST /auth/identity/code": refusal(503, "SERVICE_UNAVAILABLE", "بعداً تلاش کنید.") }, hasPassword: false });

  await page.act(({ setNewPassword }) => setNewPassword("new password"));
  await page.act(({ save }) => save());

  assert.deepEqual([page.now.codeStep.isOpen, told[0]?.description], [false, "بعداً تلاش کنید."]);
  await page.close();
});
