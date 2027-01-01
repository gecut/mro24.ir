import assert from "node:assert/strict";
import test from "node:test";

import { captureLogs } from "@repo/observability/testing";
import { otpBrowser } from "@test/otp-browser";
import { keptPage, runFeature } from "@test/run-feature";

import { useWebOtp } from "./web-otp.feature.client";

async function run(within?: ReturnType<typeof keptPage>["Kept"]) {
  const browser = otpBrowser();
  const codes: string[] = [];
  const page = await runFeature(() => {
    browser.install();
    useWebOtp((code) => void codes.push(code));
  }, { within });

  return { codes, page, requests: browser.requests };
}

test("the code of an SMS reaches the field, and the next SMS does too", async () => {
  const { codes, page, requests } = await run();

  assert.equal(requests.length, 1);
  assert.deepEqual(requests[0]?.otp, { transport: ["sms"] });
  await page.act(() => requests[0]?.receive("123456"));
  assert.deepEqual(codes, ["123456"]);
  // The first code may be refused, or another one was asked for.
  assert.equal(requests.length, 2);
  await page.act(() => requests[1]?.receive("654321"));
  assert.deepEqual(codes, ["123456", "654321"]);
  await page.close();
});

test("a browser without WebOTP is left alone", async () => {
  const codes: string[] = [];
  const page = await runFeature(() => {
    Object.defineProperty(window.navigator, "credentials", { configurable: true, value: { get: () => assert.fail("asked") } });
    useWebOtp((code) => void codes.push(code));
  });

  assert.deepEqual(codes, []);
  await page.close();
});

test("the request ends with the field, also on a page that Next.js keeps, and starts again with it", async () => {
  const kept = keptPage();
  const { codes, page, requests } = await run(kept.Kept);

  await page.act(() => kept.hide());
  assert.equal(requests[0]?.signal.aborted, true);
  await page.act(() => kept.show());
  assert.equal(requests.length, 2);
  await page.close();
  assert.equal(requests[1]?.signal.aborted, true);
  assert.deepEqual(codes, []);
});

test("an aborted request is no failure; another one is written once and not tried again", async () => {
  const logs = captureLogs("web");
  // The logger is loaded with the first failure.
  const written = () => new Promise((resolve) => setTimeout(resolve, 300)).then(() => logs.records().filter(({ event }) => event === "web.otp.read_failed").length);

  try {
    const dismissed = await run();

    await dismissed.page.act(() => dismissed.requests[0]?.fail(new DOMException("dismissed", "AbortError")));
    assert.equal(dismissed.requests.length, 1);
    await dismissed.page.close();
    assert.equal(await written(), 0);
    const broken = await run();

    await broken.page.act(() => broken.requests[0]?.fail(new DOMException("no", "NotSupportedError")));
    assert.equal(await written(), 1);
    assert.equal(broken.requests.length, 1);
    await broken.page.close();
  } finally {
    logs.restore();
  }
});
