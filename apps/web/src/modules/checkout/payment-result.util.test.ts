import assert from "node:assert/strict";
import test from "node:test";

import { type PaymentRejectionReason, paymentResultOutcomes } from "@repo/contracts/cms";

import { paymentResultCopy, purchasedOrderId, readPaymentResult } from "./payment-result.util";

const refund = "مبلغ به‌صورت خودکار به حساب شما برمی‌گردد.";

test("readPaymentResult keeps a rejected outcome with its reason and order id", () => {
  assert.deepEqual(readPaymentResult({ orderId: "42", outcome: "rejected", reason: "order-expired" }), {
    orderId: "42",
    outcome: "rejected",
    reason: "order-expired",
  });
});

test("readPaymentResult reads the first value of a repeated parameter", () => {
  assert.equal(readPaymentResult({ outcome: ["succeeded", "x"] }).outcome, "succeeded");
});

for (const outcome of paymentResultOutcomes) {
  test(`readPaymentResult keeps the shared outcome ${outcome}`, () => {
    assert.equal(readPaymentResult({ outcome }).outcome, outcome);
  });

  test(`paymentResultCopy covers the shared outcome ${outcome}`, () => {
    const copy = paymentResultCopy({ orderId: null, outcome, reason: null }, null);

    assert.ok(copy.title.length > 0);
    assert.ok(copy.description.length > 0);
  });
}

for (const outcome of ["<script>", "invalid", "", "SUCCEEDED"]) {
  test(`readPaymentResult turns the unknown outcome ${JSON.stringify(outcome)} into error`, () => {
    assert.equal(readPaymentResult({ outcome }).outcome, "error");
  });
}

test("readPaymentResult turns a missing outcome into error", () => {
  assert.equal(readPaymentResult({}).outcome, "error");
});

for (const orderId of ["4/../x", "", "1234567890123", "-1", "1.5"]) {
  test(`readPaymentResult drops the order id ${JSON.stringify(orderId)}`, () => {
    assert.equal(readPaymentResult({ orderId, outcome: "succeeded" }).orderId, null);
  });
}

test("readPaymentResult keeps a twelve digit order id", () => {
  assert.equal(readPaymentResult({ orderId: "123456789012", outcome: "succeeded" }).orderId, "123456789012");
});

test("readPaymentResult drops the reason unless the outcome is rejected", () => {
  assert.equal(readPaymentResult({ outcome: "succeeded", reason: "order-expired" }).reason, null);
});

test("readPaymentResult drops an unknown reason on a rejected outcome", () => {
  assert.equal(readPaymentResult({ outcome: "rejected", reason: "<b>" }).reason, null);
});

const rejectedCases: [null | PaymentRejectionReason, string][] = [
  ["order-expired", "مهلت پرداخت این سفارش تمام شده بود."],
  ["order-cancelled", "این سفارش لغو شده بود."],
  ["order-already-paid", "این سفارش قبلاً پرداخت شده است."],
  ["amount-mismatch", "مبلغ پرداخت با مبلغ سفارش یکسان نبود."],
  ["session-expired", "نشست پرداخت منقضی شده بود."],
  [null, "نشست پرداخت منقضی شده بود."],
];

for (const [reason, sentence] of rejectedCases) {
  test(`a payment rejected for ${String(reason)} names the reason and the refund`, () => {
    const { description, title, tone } = paymentResultCopy({ orderId: "42", outcome: "rejected", reason }, null);

    assert.deepEqual({ description, title, tone }, { description: `${sentence} ${refund}`, title: "پرداخت ثبت نشد", tone: "danger" });
  });
}

test("a paid order is named by its number, when the shop could say it", () => {
  const titleOf = (number: null | string) => paymentResultCopy({ orderId: "42", outcome: "succeeded", reason: null }, number).title;

  assert.equal(titleOf("MO-1042"), "سفارش شما با شماره MO-1042 با موفقیت ثبت گردید");
  assert.equal(titleOf(null), "سفارش شما با موفقیت ثبت گردید");
});

test("only a payment that certainly failed offers another one", () => {
  const retries = paymentResultOutcomes.filter((outcome) => paymentResultCopy({ orderId: "42", outcome, reason: null }, null).canRetry);

  assert.deepEqual([...retries].sort(), ["cancelled", "failed", "rejected"]);
});

test("only a paid or pending payment of a shop order may count as a purchase", () => {
  const order = (outcome: string, orderId?: string) =>
    purchasedOrderId(readPaymentResult({ orderId, outcome, target: "order" }));

  assert.equal(order("succeeded", "42"), 42);
  // The shop can book the payment while the customer still reads the page.
  assert.equal(order("pending", "42"), 42);
  for (const outcome of ["cancelled", "failed", "rejected", "error", "invented"]) assert.equal(order(outcome, "42"), null);
  assert.equal(order("succeeded"), null);
  assert.equal(order("succeeded", "0"), null);
});
