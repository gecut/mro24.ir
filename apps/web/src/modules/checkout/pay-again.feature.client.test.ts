import assert from "node:assert/strict";
import test from "node:test";

import { refusal, runFeature } from "@test/run-feature";

import { usePayAgain } from "./pay-again.feature.client";

const run = (answer: unknown) => runFeature(() => usePayAgain(42), { answers: { "POST /payments/attempts": answer }, cookie: "nexload_sid_set=1" });

test("paying again opens the gateway for the same order, once for a double press", async () => {
  const page = await run({ redirectUrl: "https://gateway.test/42" });

  await page.act(({ pay }) => {
    void pay();

    return pay();
  });

  assert.deepEqual(page.calls.map(({ body }) => (body as { orderId: number }).orderId), [42]);
  assert.deepEqual(page.left, ["https://gateway.test/42"]);
  assert.equal(page.now.isPending, true);
  await page.close();
});

test("a gateway that does not open says why, and the next press tries with the same key", async () => {
  const page = await run(refusal(503, "SERVICE_UNAVAILABLE", "درگاه پاسخ نمی‌دهد."));

  await page.act(({ pay }) => pay());
  assert.equal(page.now.error, "درگاه پاسخ نمی‌دهد.");
  assert.equal(page.now.isPending, false);
  await page.act(({ pay }) => pay());
  const keys = page.calls.map(({ body }) => (body as { idempotencyKey: string }).idempotencyKey);

  assert.equal(keys.length, 2);
  assert.equal(keys[0], keys[1]);
  await page.close();
});

test("an order that takes no payment any more leads to the dashboard", async () => {
  const page = await run(refusal(409, "CONFLICT", "درخواست با وضعیت فعلی سازگار نیست."));

  await page.act(({ pay }) => pay());

  assert.match(page.now.error ?? "", /در داشبورد ببینید/);
  assert.deepEqual(page.left, []);
  await page.close();
});
