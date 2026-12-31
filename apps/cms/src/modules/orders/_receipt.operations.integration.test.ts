import type { OrderReceipt } from "@repo/contracts/cms";
import type { Payload } from "payload";

import assert from "node:assert/strict";
import test from "node:test";

import { orderReceiptSchema } from "@repo/contracts/cms";
import { createLocalReq, initTransaction, killTransaction } from "payload";
import * as z from "zod";

import type { Order } from "../../generated/payload-types";

import {
  createFixtureCustomer,
  createFixtureOrder,
  createFixturePaidPayment,
  createFixtureVariant,
  fixtureOperationErrors,
  fixtureStaffUser,
} from "../../../test/commerce-fixtures";
import { integrationPayload } from "../../../test/integration";

const payload = await integrationPayload();

const operation = undefined as never;

if (!payload) {
  test.skip("TEST_DATABASE_URL is not set", () => {});
} else {
  // The helpers close over the narrowed client: `payload` is not narrowed inside a nested function.
  const database: Payload = payload;

  const PAID_AT = "2026-12-01T09:00:00.000Z";

  /** An order of 3 pieces for 300,000 Toman whose payment took money. Only a paid one has that in its history. */
  async function fixtureOrder({ isPaid = true, status = "processing" as Order["status"], } = {}) {
    const variant = await createFixtureVariant(database, { stockQuantity: 5, });
    const customer = await createFixtureCustomer(database);
    const order = await createFixtureOrder(database, {
      customer,
      finalAmount: 300_000,
      items: [{ quantity: 2, variant, }, { quantity: 1, variant, }],
      status,
    });
    const payment = await createFixturePaidPayment(database, { order, paidAmount: 300_000, });

    if (isPaid) await database.create({
      collection: "order-events",
      context: { skipRevalidate: true, },
      data: { actorId: null, actorName: "سامانه", actorType: "system", createdAt: PAID_AT, metadata: {}, order: order.id, type: "paid", },
      overrideAccess: true,
    });

    return { customer, order, payment, sku: variant.sku, };
  }

  async function staffReceipt(orderId: number, role: "admin" | "employee" = "employee"): Promise<OrderReceipt> {
    const { orderHandlers } = await import("./order.operations");
    const req = await createLocalReq({ context: { skipRevalidate: true, }, }, database);

    req.user = fixtureStaffUser(role) as unknown as typeof req.user;

    return orderHandlers.getStaffReceipt({ errors: fixtureOperationErrors, input: { orderId, }, operation, req, });
  }

  test("an employee and an admin get the same receipt of a paid order", async () => {
    const { order, sku, } = await fixtureOrder();
    const receipt = await staffReceipt(order.id);

    assert.deepEqual(await staffReceipt(order.id, "admin"), receipt);
    assert.equal(receipt.number, order.number);
    assert.equal(receipt.paidAt, PAID_AT);
    assert.equal(receipt.finalAmount, 300_000);
    assert.deepEqual(receipt.lines.map((line) => [line.sku, line.quantity, line.lineTotal]), [[sku, 2, 200_000], [sku, 1, 100_000]]);
    assert.ok(receipt.seller.name);
    assert.deepEqual(await z.encodeAsync(orderReceiptSchema, receipt), receipt);
  });

  test("staff read that an order is not paid, and a paid order that was cancelled keeps its date", async () => {
    // Money that came late or with a wrong amount is on the payment, and the order is still not paid.
    for (const status of ["pending-payment", "cancelled", "expired"] as const) {
      const { order, } = await fixtureOrder({ isPaid: false, status, });

      assert.equal((await staffReceipt(order.id)).paidAt, null, status);
    }
    const { order, } = await fixtureOrder({ status: "cancelled", });

    assert.equal((await staffReceipt(order.id)).paidAt, PAID_AT);
  });

  test("the paid refunds stand on the receipt of an employee and of an admin", async () => {
    const { order, payment, } = await fixtureOrder({ status: "delivered", });

    for (const [status, amount] of [["paid", 100_000], ["pending", 50_000]] as const) {
      await database.create({
        collection: "order-refunds",
        context: { skipRevalidate: true, },
        data: {
          amount,
          cause: "return",
          payment: payment.id,
          reason: "کالا برگشت",
          status,
          transferredAt: status === "paid" ? "2026-12-05T08:30:00.000Z" : null,
        },
        overrideAccess: true,
      });
    }
    const refunds = [{ amount: 100_000, transferredAt: "2026-12-05T08:30:00.000Z", }];

    assert.deepEqual((await staffReceipt(order.id, "employee")).refunds, refunds);
    assert.deepEqual((await staffReceipt(order.id, "admin")).refunds, refunds);
  });

  test("the seller has the phone number of the shop, else its mobile number", async () => {
    const { orderHandlers } = await import("./order.operations");
    const { order, } = await fixtureOrder();
    const req = await createLocalReq({ context: { skipRevalidate: true, }, }, database);

    req.user = fixtureStaffUser("employee") as unknown as typeof req.user;
    // Every test file reads the one row of this global, so the change is rolled back.
    await initTransaction(req);
    try {
      const phoneWith = async (data: { mobile: null | string; phone: null | string }) => {
        await database.updateGlobal({ slug: "contact-info", data, overrideAccess: true, req, });

        return (await orderHandlers.getStaffReceipt({
          errors: fixtureOperationErrors,
          input: { orderId: order.id, },
          operation,
          req,
        })).seller.phone;
      };

      assert.equal(await phoneWith({ mobile: null, phone: null, }), null);
      assert.equal(await phoneWith({ mobile: "09121234567", phone: null, }), "09121234567");
      assert.equal(await phoneWith({ mobile: "09121234567", phone: "02188776655", }), "02188776655");
    } finally {
      await killTransaction(req);
    }
  });

  test("a missing order answers a declared 404 to staff", async () => {
    await assert.rejects(staffReceipt(2_000_000_000), { code: "NOT_FOUND", defined: true, status: 404, });
  });
}
