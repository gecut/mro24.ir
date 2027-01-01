import assert from "node:assert/strict";
import test from "node:test";

import { otpBrowser } from "@test/otp-browser";
import { runLook } from "@test/run-look";

import { OtpInput } from "./otp-input.comp.client";

test("the code of an SMS goes where a typed one goes, and the keyboard can still offer it", async () => {
  const browser = otpBrowser();
  const typed: string[] = [];

  function Field() {
    browser.install();

    return <OtpInput isDisabled={false} isInvalid={false} label="کد" onChange={(code) => void typed.push(code)} value="" />;
  }
  const page = await runLook(<Field />);

  assert.equal(document.querySelector("input")?.getAttribute("autocomplete"), "one-time-code");
  await page.act(() => browser.requests[0]?.receive("123456"));
  assert.deepEqual(typed, ["123456"]);
  await page.close();
});
