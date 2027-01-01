import assert from "node:assert/strict";
import test from "node:test";

import type { EventContext } from "./message-plan.util";

import { planEventMessages } from "./message-plan.util";

const ORDER = {
  carrier: "پست پیشتاز",
  customerPhone: "09120000001",
  finalAmount: 1_250_000,
  id: 42,
  isPickup: false,
  number: "NX-00001001",
  trackingCode: null,
  wasPaid: false,
} as const;

const ADMIN = "09120000009";
const SECOND_ADMIN = "09120000008";

const withOrder = (order: Partial<EventContext["order"]> = {}): EventContext => ({
  adminPhones: [ADMIN],
  order: { ...ORDER, ...order },
});

const customer = (sms: Record<string, unknown>) => ({ audience: "customer", recipient: "09120000001", sms });

const admin = (recipient: string, sms: Record<string, unknown>) => ({ audience: "admin", recipient, sms });

const orderEvent = <T extends string>(type: T) => ({ payload: { orderId: 42 }, type });
const refundPayload = { amount: 300_000, orderId: 42, paymentId: 5, refundId: 9 };

test("order.placed yields the order-placed customer message", () => {
  assert.deepEqual(planEventMessages(orderEvent("order.placed"), withOrder()), [
    customer({ key: "order-placed", orderNumber: "NX-00001001" }),
  ]);
});

test("payment.verified with succeeded yields payment-confirmed and admin-new-order", () => {
  assert.deepEqual(
    planEventMessages(
      { payload: { orderId: 42, paymentId: 5, succeeded: true }, type: "payment.verified" },
      withOrder(),
    ),
    [
      customer({ key: "payment-confirmed", orderNumber: "NX-00001001" }),
      admin(ADMIN, { amount: 1_250_000, key: "admin-new-order", orderNumber: "NX-00001001" }),
    ],
  );
});

test("payment.verified without succeeded yields no message", () => {
  assert.deepEqual(
    planEventMessages(
      { payload: { orderId: 42, paymentId: 5, succeeded: false }, type: "payment.verified" },
      withOrder(),
    ),
    [],
  );
});

test("order.processing yields the order-processing customer message", () => {
  assert.deepEqual(planEventMessages(orderEvent("order.processing"), withOrder()), [
    customer({ key: "order-processing", orderNumber: "NX-00001001" }),
  ]);
});

test("order.delivered yields the order-delivered customer message", () => {
  assert.deepEqual(planEventMessages(orderEvent("order.delivered"), withOrder()), [
    customer({ key: "order-delivered", orderNumber: "NX-00001001" }),
  ]);
});

test("order.expired yields the order-expired customer message", () => {
  assert.deepEqual(planEventMessages(orderEvent("order.expired"), withOrder()), [
    customer({ key: "order-expired", orderNumber: "NX-00001001" }),
  ]);
});

test("order.shipped yields the order-shipped customer message with carrier and tracking code", () => {
  assert.deepEqual(planEventMessages(orderEvent("order.shipped"), withOrder()), [
    customer({
      carrier: "پست پیشتاز",
      key: "order-shipped",
      orderNumber: "NX-00001001",
      trackingCode: null,
    }),
  ]);
});

test("a pickup that is ready calls the customer to the shop in place of a parcel that was sent", () => {
  assert.deepEqual(planEventMessages(orderEvent("order.shipped"), withOrder({ isPickup: true })), [
    customer({ key: "order-ready", orderNumber: "NX-00001001" }),
  ]);
});

test("order.cancelled of a paid order yields the customer message and admin-order-cancelled", () => {
  assert.deepEqual(planEventMessages(orderEvent("order.cancelled"), withOrder({ wasPaid: true })), [
    customer({ key: "order-cancelled", orderNumber: "NX-00001001" }),
    admin(ADMIN, { key: "admin-order-cancelled", orderNumber: "NX-00001001" }),
  ]);
});

test("order.cancelled of an unpaid order yields only the customer message", () => {
  assert.deepEqual(planEventMessages(orderEvent("order.cancelled"), withOrder({ wasPaid: false })), [
    customer({ key: "order-cancelled", orderNumber: "NX-00001001" }),
  ]);
});

test("payment.rejected yields the payment-not-accepted customer message", () => {
  assert.deepEqual(
    planEventMessages({ payload: { orderId: 42, reason: "order-expired" }, type: "payment.rejected" }, withOrder()),
    [customer({ key: "payment-not-accepted", orderNumber: "NX-00001001" })],
  );
});

test("refund.opened yields admin-refund-required only", () => {
  assert.deepEqual(
    planEventMessages(
      { payload: refundPayload, type: "refund.opened" },
      { ...withOrder(), refund: { amount: 300_000 } },
    ),
    [admin(ADMIN, { amount: 300_000, key: "admin-refund-required", orderNumber: "NX-00001001" })],
  );
});

test("refund.settled yields the refund-issued customer message only", () => {
  assert.deepEqual(
    planEventMessages(
      { payload: refundPayload, type: "refund.settled" },
      { ...withOrder(), refund: { amount: 300_000 } },
    ),
    [customer({ amount: 300_000, key: "refund-issued", orderNumber: "NX-00001001" })],
  );
});

const returnPayload = { orderId: 42, returnId: 6 };

test("return.requested tells only the admins", () => {
  assert.deepEqual(planEventMessages({ payload: returnPayload, type: "return.requested" }, withOrder()), [
    admin(ADMIN, { key: "admin-new-return", orderNumber: "NX-00001001" }),
  ]);
});

test("return.decided tells only the customer, with the message of the decision", () => {
  for (const [status, key] of [["approved", "return-approved"], ["rejected", "return-rejected"]] as const) {
    assert.deepEqual(
      planEventMessages({ payload: { ...returnPayload, status }, type: "return.decided" }, withOrder()),
      [customer({ key, orderNumber: "NX-00001001" })],
    );
  }
});

test("inquiry.submitted yields admin-new-inquiry only", () => {
  assert.deepEqual(
    planEventMessages(
      { payload: { inquiryId: 3 }, type: "inquiry.submitted" },
      { adminPhones: [ADMIN], inquiry: { fullName: "مریم احمدی" } },
    ),
    [admin(ADMIN, { key: "admin-new-inquiry", senderName: "مریم احمدی" })],
  );
});

test("inventory.low-stock tells the admins which model runs out and how many are left", () => {
  assert.deepEqual(
    planEventMessages(
      { payload: { quantity: 4, variantId: 9 }, type: "inventory.low-stock" },
      { adminPhones: [ADMIN], variant: { name: "کلاه نقاب‌دار مشکی" } },
    ),
    [admin(ADMIN, { key: "admin-low-stock", productName: "کلاه نقاب‌دار مشکی", quantity: 4 })],
  );
});

test("two admin phones yield two admin messages", () => {
  assert.deepEqual(
    planEventMessages(
      { payload: { inquiryId: 3 }, type: "inquiry.submitted" },
      { adminPhones: [ADMIN, SECOND_ADMIN], inquiry: { fullName: "مریم احمدی" } },
    ),
    [
      admin(ADMIN, { key: "admin-new-inquiry", senderName: "مریم احمدی" }),
      admin(SECOND_ADMIN, { key: "admin-new-inquiry", senderName: "مریم احمدی" }),
    ],
  );
});

test("an order event without its order context is refused", () => {
  assert.throws(
    () => planEventMessages(orderEvent("order.placed"), { adminPhones: [ADMIN] }),
    /NOTIFICATION_CONTEXT_MISSING/u,
  );
});
