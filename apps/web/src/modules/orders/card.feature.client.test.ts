import assert from "node:assert/strict";
import test from "node:test";

import { keptPage, refusal, runFeature } from "@test/run-feature";
import { useState } from "react";

import type { ToastMessage } from "@/shared/lib";

import type { OrderDetail, OrderSummary } from "./_api.types";

import { useOrderCard } from "./card.feature.client";

const summary: OrderSummary = { availableActions: ["pay", "cancel"], createdAt: "2026-12-01T08:00:00.000Z", finalAmount: 125000, id: 7, isPickup: false, number: "MRO-7", status: "pending-payment" };
const detail = { ...summary, items: [], refunds: [], returns: [], reviews: [] } as unknown as OrderDetail;
const cancelled = { ...detail, availableActions: [], status: "cancelled" };
const conflict = refusal(409, "CONFLICT", "درخواست با وضعیت فعلی سازگار نیست.");

async function run(answers: Record<string, unknown> = {}, { isOpen = false, within }: { isOpen?: boolean; within?: ReturnType<typeof keptPage>["Kept"] } = {}) {
  const told: ToastMessage[] = [];
  const page = await runFeature(() => {
    // The list keeps the order, as on the page.
    const [order, setOrder] = useState(summary);

    return { order, ...useOrderCard({ isOpen, onChanged: setOrder, order, tell: (message) => void told.push(message) }) };
  }, { answers, within });

  return Object.assign(page, { told });
}

const paths = (page: { calls: Array<{ method: string; path: string }> }) => page.calls.map(({ method, path }) => `${method} ${path}`);

test("a closed card asks for nothing, and an open one reads its invoice once", async () => {
  const closed = await run();

  assert.deepEqual(closed.calls, []);
  await closed.close();
  const page = await run({ "GET /orders/7": detail }, { isOpen: true });

  assert.deepEqual(paths(page), ["GET /orders/7"]);
  assert.equal(page.now.detail?.id, 7);
  await page.close();
});

test("an invoice that could not be read says why, and is read again on request", async () => {
  let isDown = true;
  const page = await run({ "GET /orders/7": () => (isDown ? refusal(404, "NOT_FOUND", "پیدا نشد.") : detail) }, { isOpen: true });

  assert.deepEqual([page.now.error, page.calls.length], ["پیدا نشد.", 1]);
  isDown = false;
  await page.act(({ refresh }) => refresh());

  assert.deepEqual([page.now.error, page.now.detail?.id], [null, 7]);
  await page.close();
});

test("a payment leads to the gateway and stays pending on the way", async () => {
  const page = await run({ "POST /payments/attempts": { redirectUrl: "https://gateway.test/1" } });

  await page.act(({ pay }) => {
    void pay();

    return pay();
  });

  assert.deepEqual([page.left, page.calls.length, page.now.isPending], [["https://gateway.test/1"], 1, true]);
  await page.close();
});

test("an order that cannot be paid any more is read again and says so", async () => {
  const page = await run({ "GET /orders/7": { ...detail, availableActions: [], status: "paid" }, "POST /payments/attempts": conflict });

  await page.act(({ pay }) => pay());

  assert.deepEqual([page.now.can.pay, page.now.order.status, page.now.isPending], [false, "paid", false]);
  assert.equal(page.told[0]?.title, "اکنون نمی‌توان این سفارش را پرداخت کرد");
  await page.close();
});

test("a payment that ended at the gateway is started anew for the same order", async () => {
  const ended = new Set<string>();
  const page = await run({
    "POST /payments/attempts": ({ body }: { body: unknown }) => {
      const { idempotencyKey } = body as { idempotencyKey: string };

      if (ended.has(idempotencyKey)) return conflict;
      ended.add(idempotencyKey);

      return ended.size === 1 ? refusal(503, "SERVICE_UNAVAILABLE", "درگاه پاسخ نمی‌دهد.") : { redirectUrl: "https://gateway.test/2" };
    },
  });

  await page.act(({ pay }) => pay());
  assert.equal(page.told[0]?.description, "درگاه پاسخ نمی‌دهد.");
  await page.act(({ pay }) => pay());

  assert.deepEqual(page.left, ["https://gateway.test/2"]);
  await page.close();
});

test("a cancelled order changes in the list, too", async () => {
  const page = await run({ "GET /orders/7": cancelled, "POST /orders/7/cancel": { ...summary, status: "cancelled" } });
  let isDone: boolean | undefined;

  await page.act(({ cancel }) => cancel.setReason("  پشیمان شدم "));
  await page.act(async ({ cancel }) => {
    isDone = await cancel.run();
  });

  assert.equal(isDone, true);
  assert.deepEqual(page.calls[0]?.body, { reason: "پشیمان شدم" });
  assert.deepEqual([page.now.order.status, page.now.can.cancel, page.now.cancel.reason, page.now.isPending], ["cancelled", false, "", false]);
  assert.equal(page.told[0]?.title, "سفارش لغو شد");
  await page.close();
});

test("a refused cancellation keeps the reason and tells why", async () => {
  const page = await run({ "POST /orders/7/cancel": refusal(409, "CONFLICT", "سفارش ارسال شده است.") });

  await page.act(({ cancel }) => cancel.setReason("پشیمان شدم"));
  await page.act(({ cancel }) => cancel.run());

  assert.deepEqual(page.told, [{ description: "سفارش ارسال شده است.", title: "لغو سفارش ناموفق بود", tone: "danger" }]);
  assert.deepEqual([page.now.cancel.reason, page.now.isPending], ["پشیمان شدم", false]);
  await page.close();
});

test("a reason that is too short or too long is named and nothing is sent", async () => {
  const page = await run();

  await page.act(({ cancel }) => cancel.run());
  await page.act(({ cancel }) => cancel.setReason("a".repeat(501)));
  await page.act(({ cancel }) => cancel.run());

  assert.deepEqual(page.told.map(({ title }) => title), ["دلیل لغو را بنویسید (حداقل ۳ نویسه).", "دلیل لغو حداکثر ۵۰۰ نویسه است."]);
  assert.deepEqual(page.calls, []);
  await page.close();
});

test("a second press while a cancellation is on its way sends nothing", async () => {
  const page = await run({ "POST /orders/7/cancel": () => new Promise(() => {}) });

  await page.act(({ cancel }) => cancel.setReason("پشیمان شدم"));
  await page.act(({ cancel }) => cancel.run());
  await page.act(({ cancel }) => cancel.run());
  await page.act(({ pay }) => pay());

  assert.deepEqual(paths(page), ["POST /orders/7/cancel"]);
  await page.close();
});

for (const way of ["the same page", "another page of the shop"]) {
  test(`a customer who comes back from the gateway to ${way} can pay again and sees what became of the order`, async () => {
    const { hide, Kept, show } = keptPage();
    const page = await run({ "GET /orders/7": detail, "POST /payments/attempts": { redirectUrl: "https://gateway.test/1" } }, { within: Kept });

    await page.act(({ pay }) => pay());
    assert.equal(page.now.isPending, true);
    await page.act(() => {
      if (way === "the same page") window.dispatchEvent(Object.assign(new Event("pageshow"), { persisted: true }));
      else hide();
    });
    await page.act(() => show());

    assert.equal(page.now.isPending, false);
    assert.deepEqual(paths(page), ["POST /payments/attempts", "GET /orders/7"]);
    await page.close();
  });
}
