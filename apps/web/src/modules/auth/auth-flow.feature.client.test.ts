import assert from "node:assert/strict";
import test from "node:test";

import { refusal, runFeature } from "@test/run-feature";

import { signedInEvent, type ToastMessage } from "@/shared/lib";

import { type AuthCodes, newAuthCodes, useAuthFlow } from "./auth-flow.feature.client";

const phone = "09121234567";
const challenge = { challengeToken: "token-1", expiresAt: "2026-12-30T10:00:00.000Z" };
const member = { isNewCustomer: false, requiresProfileCompletion: false, userId: 5 };
const newcomer = { ...member, firstPasswordToken: "first-1", isNewCustomer: true };
const wrongCode = refusal(401, "UNAUTHORIZED", "ابتدا وارد شوید.");

async function run(answers: Record<string, unknown> = {}, codesRef?: { current: AuthCodes }) {
  const events: string[] = [];
  const told: ToastMessage[] = [];
  const page = await runFeature(
    () => useAuthFlow({ codesRef, onSignedIn: () => void events.push("done"), tell: (message) => void told.push(message) }),
    { answers: { "POST /auth/otp/request": challenge, "POST /auth/otp/verify": member, ...answers } },
  );

  window.addEventListener(signedInEvent, () => void events.push("signed in"));

  return Object.assign(page, { events, told });
}

type Page = Awaited<ReturnType<typeof run>>;

async function askForCode(page: Page, typed = phone) {
  await page.act(({ changePhone }) => changePhone(typed));
  await page.act(({ submitPhone }) => submitPhone());
}

async function chooseNewPassword(page: Page, password: string, again = password) {
  await page.act(({ changeNewPassword }) => changeNewPassword(password));
  await page.act(({ changeConfirmPassword }) => changeConfirmPassword(again));
  await page.act(({ submitNewPassword }) => submitNewPassword());
}

const paths = (page: Page) => page.calls.map(({ path }) => path);

test("the last digit of the code signs in, tells the page and ends the flow", async () => {
  const page = await run();

  await askForCode(page, "۰۹۱۲ ۱۲۳ ۴۵۶۷");
  assert.equal(page.now.step, "otp");
  assert.equal(page.now.phone, "۰۹۱۲ ۱۲۳ ۴۵۶۷");
  assert.equal(page.now.resendIn, "۰۱:۰۰");
  assert.equal(page.told[0]?.title, "کد تایید ارسال شد");
  await page.act(({ changeOtp }) => changeOtp("۱۲۳۴۵"));
  assert.equal(page.calls.length, 1);
  await page.act(({ changeOtp }) => changeOtp("۱۲۳۴۵۶"));

  assert.deepEqual(page.calls, [
    { body: { phone }, method: "POST", path: "/auth/otp/request" },
    { body: { challengeToken: "token-1", code: "123456", phone }, method: "POST", path: "/auth/otp/verify" },
  ]);
  assert.deepEqual(page.events, ["signed in", "done"]);
  // The visitor is about to leave, so nothing may be pressed again.
  assert.equal(page.now.pending, "checking");
  await page.close();
});

test("a number without its zero or with the code of the country is the same number", async () => {
  const page = await run();

  for (const typed of ["9121234567", "+989121234567"]) {
    await page.act(({ changePhone }) => changePhone(typed));
    assert.equal(page.now.phone, "۰۹۱۲ ۱۲۳ ۴۵۶۷");
  }
  await page.close();
});

test("an incomplete number says so under the field and sends nothing", async () => {
  const page = await run();

  await askForCode(page, "0912");
  assert.ok(page.now.fieldError);
  await page.act(({ choosePassword }) => choosePassword());

  assert.equal(page.now.fieldError, "ابتدا شماره موبایل معتبر وارد کنید.");
  assert.equal(page.now.step, "phone");
  assert.deepEqual(page.calls, []);
  await page.close();
});

test("a code that could not be sent keeps the number and says why", async () => {
  const page = await run({ "POST /auth/otp/request": refusal(503, "SMS_DELIVERY_FAILED", "کمی بعد دوباره تلاش کنید.") });

  await askForCode(page);

  assert.equal(page.now.generalError, "کمی بعد دوباره تلاش کنید.");
  assert.equal(page.now.step, "phone");
  assert.equal(page.now.pending, null);
  await page.close();
});

test("a wrong code is marked and told, and the next try may be right", async () => {
  let isWrong = true;
  const page = await run({ "POST /auth/otp/verify": () => (isWrong ? wrongCode : member) });

  await askForCode(page);
  await page.act(({ changeOtp }) => changeOtp("111111"));
  assert.equal(page.now.isOtpInvalid, true);
  assert.deepEqual(page.told.at(-1), { description: "کد درست نیست یا زمان آن تمام شده است.", title: "کد تایید اشتباه است", tone: "danger" });
  assert.deepEqual(page.events, []);
  isWrong = false;
  await page.act(({ submitOtp }) => submitOtp());

  assert.deepEqual(page.events, ["signed in", "done"]);
  await page.close();
});

test("half a code is told and not sent", async () => {
  const page = await run();

  await askForCode(page);
  await page.act(({ changeOtp }) => changeOtp("12"));
  await page.act(({ submitOtp }) => submitOtp());

  assert.equal(page.told.at(-1)?.title, "کد تایید ناقص است");
  assert.equal(page.calls.length, 1);
  await page.close();
});

test("the same number goes on with the code of a moment ago, also in a sign-in that was closed", async () => {
  const codesRef = { current: newAuthCodes() };
  const first = await run({}, codesRef);

  await askForCode(first);
  await first.act(({ editPhone }) => editPhone());
  await askForCode(first);
  assert.equal(first.calls.length, 1);
  await first.close();
  const second = await run({}, codesRef);

  await askForCode(second);
  assert.equal(second.now.step, "otp");
  await second.act(({ changeOtp }) => changeOtp("123456"));

  assert.deepEqual(paths(second), ["/auth/otp/verify"]);
  await second.close();
});

test("the password signs in, and a wrong one does not tell whether the number has an account", async () => {
  let isWrong = true;
  const page = await run({ "POST /auth/password/login": () => (isWrong ? wrongCode : member) });

  await page.act(({ changePhone }) => changePhone(phone));
  await page.act(({ choosePassword }) => choosePassword());
  assert.equal(page.now.step, "password");
  await page.act(({ submitPassword }) => submitPassword());
  assert.equal(page.now.fieldError, "لطفاً رمز عبور خود را وارد کنید.");
  await page.act(({ changePassword }) => changePassword("a-password"));
  await page.act(({ submitPassword }) => submitPassword());
  assert.equal(page.now.generalError, "شماره موبایل یا رمز عبور درست نیست.");
  isWrong = false;
  await page.act(({ submitPassword }) => submitPassword());

  assert.deepEqual(page.events, ["signed in", "done"]);
  await page.close();
});

test("a new customer is signed in at once and may go on without a password", async () => {
  const page = await run({ "POST /auth/otp/verify": { ...member, isNewCustomer: true } });

  await askForCode(page);
  await page.act(({ changeOtp }) => changeOtp("123456"));
  assert.equal(page.now.step, "set-password");
  assert.equal(page.now.pending, null);
  assert.deepEqual(page.events, ["signed in"]);
  await page.act(({ skipPassword }) => skipPassword());

  assert.deepEqual(page.events, ["signed in", "done"]);
  await page.close();
});

test("the first password of a new customer needs no second code", async () => {
  const page = await run({ "POST /auth/otp/verify": newcomer, "POST /auth/password/first": { success: true } });

  await askForCode(page);
  await page.act(({ changeOtp }) => changeOtp("123456"));
  await chooseNewPassword(page, "short");
  assert.match(page.now.fieldError ?? "", /۸/u);
  await chooseNewPassword(page, "long-enough", "different");
  assert.equal(page.now.fieldError, "تکرار رمز عبور با رمز عبور یکسان نیست.");
  await chooseNewPassword(page, "long-enough");

  assert.deepEqual(paths(page), ["/auth/otp/request", "/auth/otp/verify", "/auth/password/first"]);
  assert.deepEqual(page.calls.at(-1)?.body, { firstPasswordToken: "first-1", newPassword: "long-enough" });
  assert.deepEqual(page.events, ["signed in", "done"]);
  await page.close();
});

test("a first password that comes too late is proven with another code", async () => {
  const page = await run({
    "POST /auth/identity/code": { expiresAt: challenge.expiresAt },
    "POST /auth/otp/verify": newcomer,
    "POST /auth/password/change": {},
    "POST /auth/password/first": refusal(400, "WRONG_PROOF", "رمز یا کد تأیید درست نیست."),
  });

  await askForCode(page);
  await page.act(({ changeOtp }) => changeOtp("123456"));
  await chooseNewPassword(page, "long-enough");
  assert.equal(page.now.step, "set-password-otp");
  assert.equal(page.now.pending, null);
  await page.act(({ changeOtp }) => changeOtp("654321"));

  assert.deepEqual(page.calls.at(-1)?.body, { newPassword: "long-enough", proof: { code: "654321", kind: "code" } });
  assert.deepEqual(page.events, ["signed in", "done"]);
  await page.close();
});

test("a forgotten password: the code and the new password go together and sign in", async () => {
  const page = await run({ "POST /auth/password/reset": member, "POST /auth/password/reset/request": challenge });

  await page.act(({ changePhone }) => changePhone(phone));
  await page.act(({ choosePassword }) => choosePassword());
  await page.act(({ forgetPassword }) => forgetPassword());
  assert.equal(page.now.step, "reset-otp");
  await page.act(({ changeOtp }) => changeOtp("123456"));
  assert.equal(page.now.step, "reset-password");
  await chooseNewPassword(page, "long-enough");

  assert.deepEqual(page.calls.at(-1)?.body, { challengeToken: "token-1", code: "123456", password: "long-enough", phone });
  assert.deepEqual(page.events, ["signed in", "done"]);
  await page.close();
});

test("a wrong reset code leads back to the code, marked", async () => {
  const page = await run({ "POST /auth/password/reset": wrongCode, "POST /auth/password/reset/request": challenge });

  await page.act(({ changePhone }) => changePhone(phone));
  await page.act(({ choosePassword }) => choosePassword());
  await page.act(({ forgetPassword }) => forgetPassword());
  await page.act(({ changeOtp }) => changeOtp("123456"));
  await chooseNewPassword(page, "long-enough");

  assert.equal(page.now.step, "reset-otp");
  assert.equal(page.now.isOtpInvalid, true);
  assert.equal(page.told.at(-1)?.title, "کد بازیابی اشتباه است");
  await page.close();
});

test("lines of the guest cart that did not come along are told by name", async () => {
  const page = await run({ "POST /auth/otp/verify": { ...member, skippedCartItems: [{ title: "شیر", variantId: 3 }] } });

  await askForCode(page);
  await page.act(({ changeOtp }) => changeOtp("123456"));

  assert.ok(page.told.some(({ description }) => description === "شیر"));
  assert.deepEqual(page.events, ["signed in", "done"]);
  await page.close();
});
