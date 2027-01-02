import assert from "node:assert/strict";
import test from "node:test";

import { toast } from "@heroui/react";
import { runLook } from "@test/run-look";

import { signedOutEvent } from "@/shared/lib";

import type { OrderSummary } from "./_api.types";

import { OrdersPanel } from "./panel.comp.client";
import { useOrdersPanel } from "./panel.feature.client";

const order: OrderSummary = { availableActions: ["cancel", "pay"], createdAt: "2026-12-02T08:00:00.000Z", finalAmount: 125000, id: 7, isPickup: false, number: "MRO-7", status: "pending-payment" };
const detail = {
  ...order,
  address: { addressLine: "خیابان آزادی", city: "تهران", plaque: "", unit: "" },
  discountAmount: 0,
  items: [{ id: 1, lineTotal: 100000, productSnapshot: { title: "برنج", variantTitle: "" }, quantity: 2, unitPrice: 50000 }],
  refunds: [],
  returns: [],
  reviews: [{ body: "خیلی خوب", createdAt: "2026-12-03T08:00:00.000Z", id: 1, rating: 4, status: "approved" }],
  shippingAmount: 25000,
  shippingMethod: { title: "پیک" },
};

function Page({ orders }: { orders: OrderSummary[] }) {
  return <OrdersPanel panel={useOrdersPanel({ initial: orders, openOrderId: null })} />;
}

test("the open card shows its invoice, its reviews and the ways that are left", async () => {
  const page = await runLook(<Page orders={[order]} />, { answers: { "GET /orders/7": detail } });

  for (const text of ["فاکتور سفارش", "برنج × ۲", "روش ارسال: پیک", "تهران، خیابان آزادی", "خیلی خوب", "در انتظار پرداخت"]) assert.ok(page.text().includes(text), text);
  assert.ok(page.button("پرداخت دوباره"));
  assert.ok(page.button("لغو سفارش"));
  assert.throws(() => page.button("درخواست مرجوعی"));
  await page.press("بستن جزئیات");
  assert.ok(page.button("جزئیات سفارش"));
  await page.close();
});

test("a cancellation asks for its reason in a sheet and closes it when the order is cancelled", async () => {
  let status = "pending-payment";
  const page = await runLook(<Page orders={[order]} />, {
    answers: {
      "GET /orders/7": () => ({ ...detail, availableActions: status === "cancelled" ? [] : order.availableActions, status }),
      "POST /orders/7/cancel": () => {
        status = "cancelled";

        return { ...order, status };
      },
    },
  });

  await page.press("لغو سفارش");
  assert.match(page.text(), /لغو سفارش MRO-7/);
  await page.type("textarea[name=cancel-reason]", "پشیمان شدم");
  // The button of the sheet stands after the one of the card.
  await page.act(() => [...document.querySelectorAll("button")].findLast(({ textContent }) => textContent.trim() === "لغو سفارش")?.click());

  assert.deepEqual(page.calls.find(({ method }) => method === "POST")?.body, { reason: "پشیمان شدم" });
  assert.match(page.text(), /لغوشده/);
  await page.close();
});

test("a filter without orders says so", async () => {
  const page = await runLook(<Page orders={[order]} />, { answers: { "GET /orders/7": detail } });

  assert.ok(!page.text().includes("سفارشی با این وضعیت ندارید."));
  await page.press("تحویل‌شده");

  assert.ok(page.text().includes("سفارشی با این وضعیت ندارید."));
  await page.close();
});

test("a person who changes during a press leaves no sheet, no message and a free button", async () => {
  const shown: unknown[] = [];
  const { danger } = toast;
  // Without the region of the layout a message is only seen where it is queued.
  toast.danger = (title) => String(shown.push(title));

  try {
    const page = await runLook(<Page orders={[{ ...order, availableActions: ["request-return"] }]} />, { answers: { "GET /orders/7": () => new Promise(() => {}) } });

    await page.press("درخواست مرجوعی");
    assert.equal(page.button("درخواست مرجوعی").dataset.pending, "true");
    await page.act(() => void window.dispatchEvent(new Event(signedOutEvent)));

    assert.equal(page.button("درخواست مرجوعی").dataset.pending, undefined);
    assert.equal(document.querySelector('[role="dialog"]'), null);
    assert.deepEqual(shown, []);
    await page.close();
  } finally {
    toast.danger = danger;
  }
});
