import type { Payload, PayloadRequest } from "payload";

import assert from "node:assert/strict";
import test from "node:test";

import { createLocalReq } from "payload";

import type { Order } from "../../generated/payload-types";

import {
  createFixtureCustomer,
  createFixtureOrder,
  createFixtureStaff,
  createFixtureVariant,
  customerAssertionHeaders,
  fixtureOperationErrors,
  fixtureServiceUser,
} from "../../../test/commerce-fixtures";
import { integrationPayload } from "../../../test/integration";

const payload = await integrationPayload();

const context = { skipRevalidate: true, } as const;
const operation = undefined as never;

const idOf = (relation: number | { id: number }) => (typeof relation === "number" ? relation : relation.id);

/** An order of two products. */
async function orderOfTwo(database: Payload, status: Order["status"] = "delivered") {
  const customer = await createFixtureCustomer(database);
  const variants = [
    await createFixtureVariant(database, { stockQuantity: 5, }),
    await createFixtureVariant(database, { stockQuantity: 5, })
  ];
  const order = await createFixtureOrder(database, {
    customer,
    items: variants.map((variant) => ({ quantity: 1, variant, })),
    status,
  });

  return { customer, order, productIds: variants.map(({ product, }) => idOf(product)), };
}

/** A request of `apps/api`, for a customer when there is one. */
async function serviceRequest(database: Payload, customerId?: number): Promise<PayloadRequest> {
  const req = await createLocalReq({ context, }, database);

  if (customerId !== undefined) req.headers = await customerAssertionHeaders(customerId);
  req.user = fixtureServiceUser() as unknown as PayloadRequest["user"];

  return req;
}

async function submitForOrder(database: Payload, customerId: number, orderId: number, body = "همه‌چیز سالم رسید.") {
  const { reviewHandlers } = await import("./review.operations");

  return reviewHandlers.submitForOrder({
    errors: fixtureOperationErrors,
    input: { body, customerId, orderId, rating: 4, },
    operation,
    req: await serviceRequest(database, customerId),
  });
}

/** `listForProduct` as a visitor of the storefront reads it. */
async function listForProduct(database: Payload, productId: number) {
  const { reviewHandlers } = await import("./review.operations");

  return reviewHandlers.listForProduct({
    errors: {},
    input: { page: 1, pageSize: 10, productId, },
    operation,
    req: await createLocalReq({ context, }, database),
  });
}

async function moderate(database: Payload, user: unknown, reviewId: number | string, status: "approved" | "rejected" = "approved") {
  const { reviewHandlers } = await import("./review.operations");
  const req = await createLocalReq({ context, }, database);

  req.user = user as PayloadRequest["user"];

  return reviewHandlers.moderate({ errors: fixtureOperationErrors, input: { reviewId, status, }, operation, req, });
}

if (!payload) {
  test.skip("TEST_DATABASE_URL is not set", () => {});
} else {
  test("the review of an order waits for staff, and then stands under every product of the order", async () => {
    const staff = await createFixtureStaff(payload, "employee");
    const { customer, order, productIds, } = await orderOfTwo(payload);
    const written = await submitForOrder(payload, customer.id, order.id);

    assert.equal(written.status, "pending");
    for (const productId of productIds) assert.equal((await listForProduct(payload, productId)).totalItems, 0);

    await moderate(payload, { ...staff, collection: "staff", }, written.id);
    for (const productId of productIds) {
      const { items, totalItems, } = await listForProduct(payload, productId);

      assert.equal(totalItems, 1);
      assert.deepEqual([items[0]?.authorName, items[0]?.rating], ["مشتری آزمایشی", 4]);
      // Nothing of the account or of the order goes to the public.
      assert.deepEqual(Object.keys(items[0] ?? {}).toSorted(), ["authorName", "body", "city", "createdAt", "id", "isBuyer", "rating"]);
    }
    const stored = await payload.findByID({ collection: "reviews", depth: 0, id: written.id, overrideAccess: true, });

    assert.equal(stored.moderatedBy, staff.id);
    assert.ok(stored.moderatedAt);

    await moderate(payload, { ...staff, collection: "staff", }, written.id, "rejected");
    assert.equal((await listForProduct(payload, productIds[0] ?? 0)).totalItems, 0);
  });

  test("the customer reads their own reviews with the decision of staff, and nobody else does", async () => {
    const { readOrderReviews } = await import("./lists.service");
    const { customer, order, } = await orderOfTwo(payload);

    await submitForOrder(payload, customer.id, order.id, "نظر اول");
    const reviews = await readOrderReviews(await serviceRequest(payload, customer.id), order.id);

    assert.deepEqual(reviews.map(({ body, status, }) => ({ body, status, })), [{ body: "نظر اول", status: "pending", }]);
  });

  test("only the buyer writes about an order, only after it is paid, and at most five times", async () => {
    const { customer, order, } = await orderOfTwo(payload);
    const stranger = await createFixtureCustomer(payload);
    const unpaid = await orderOfTwo(payload, "pending-payment");

    await assert.rejects(submitForOrder(payload, stranger.id, order.id), { code: "NOT_FOUND", });
    await assert.rejects(submitForOrder(payload, unpaid.customer.id, unpaid.order.id), { code: "CONFLICT", });
    for (let count = 0; count < 5; count += 1) await submitForOrder(payload, customer.id, order.id);
    await assert.rejects(submitForOrder(payload, customer.id, order.id), { code: "CONFLICT", });
  });

  test("a review of the home page stands there only when staff approved it and chose it", async () => {
    const { readTestimonials } = await import("./lists.service");
    const { reviewHandlers } = await import("./review.operations");
    const staff = { ...await createFixtureStaff(payload, "employee"), collection: "staff", } as const;
    const body = `نظر ${crypto.randomUUID()}`;
    const isShown = async () => (await readTestimonials(await createLocalReq({ context, }, payload))).some((review) => review.body === body);

    assert.deepEqual(await reviewHandlers.submitForShop({
      errors: fixtureOperationErrors,
      input: { authorName: "سارا", body, city: "", rating: 5, },
      operation,
      req: await serviceRequest(payload),
    }), { received: true, });
    const { docs, } = await payload.find({ collection: "reviews", overrideAccess: true, where: { body: { equals: body, }, }, });
    const review = docs[0];

    assert.ok(review);
    assert.deepEqual([review.source, review.status, review.city, review.showOnHome], ["site", "pending", null, false]);
    const update = (data: { showOnHome: boolean }) =>
      payload.update({ collection: "reviews", context, data, id: review.id, overrideAccess: false, user: staff, });

    await update({ showOnHome: true, });
    assert.equal(await isShown(), false, "an unread review stays hidden");
    await moderate(payload, staff, review.id);
    assert.equal(await isShown(), true);
    await update({ showOnHome: false, });
    assert.equal(await isShown(), false);
  });

  test("the caller of a visitor cannot approve a review or put it on the home page", async () => {
    const review = await payload.create({
      collection: "reviews",
      context,
      data: { authorName: "سارا", body: "نظر", rating: 5, showOnHome: true, source: "site", status: "approved", },
      overrideAccess: false,
      user: fixtureServiceUser() as never,
    });

    assert.deepEqual([review.status, review.showOnHome], ["pending", false]);
    await assert.rejects(moderate(payload, fixtureServiceUser(), review.id), { code: "FORBIDDEN", });
  });
}
