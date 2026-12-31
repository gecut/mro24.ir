import assert from "node:assert/strict";
import test from "node:test";

import { runLook } from "@test/run-look";

import { useAccountGate } from "@/shared/lib/client";

import { AccountGateProvider } from "./account-gate.provider.client";

// The gate loads its modal with the first press. Loaded here, so that no test waits for the disk.
await import("./_modal.comp.client");

const reason = "برای افزودن محصول ابتدا وارد شوید.";
const challenge = { challengeToken: "token-1", expiresAt: "2026-12-30T10:00:00.000Z" };

function Opener() {
  const openGate = useAccountGate();

  return <button onClick={() => openGate({ reason })} type="button">افزودن به علاقه‌مندی‌ها</button>;
}

const open = (answers: Record<string, unknown>) => runLook(<AccountGateProvider><Opener /></AccountGateProvider>, { answers });

async function askForCode(page: Awaited<ReturnType<typeof open>>) {
  await page.press("افزودن به علاقه‌مندی‌ها");
  assert.ok(page.text().includes(reason));
  await page.type('input[type="tel"]', "09121234567");
  await page.press("دریافت کد تایید ۶ رقمی");
  assert.match(page.text(), /۰۹۱۲ ۱۲۳ ۴۵۶۷/u);
}

test("a gate that is closed and opened again goes on with the code that was sent", async () => {
  const page = await open({ "POST /auth/otp/request": challenge });

  await askForCode(page);
  await page.press("بستن پنجره ورود");
  await askForCode(page);

  // The shop would refuse a second code within the minute.
  assert.equal(page.calls.length, 1);
  await page.close();
});

test("a new customer may skip the password, and the gate closes", async () => {
  const page = await open({
    "POST /auth/otp/request": challenge,
    "POST /auth/otp/verify": { isNewCustomer: true, requiresProfileCompletion: true, userId: 9 },
  });

  await askForCode(page);
  await page.type('input[autocomplete="one-time-code"]', "123456");
  assert.match(page.text(), /تعیین رمز عبور اختیاری است/u);
  await page.press("رد کردن و ادامه");

  assert.doesNotMatch(page.text(), /تعیین رمز عبور/u);
  await page.close();
});
