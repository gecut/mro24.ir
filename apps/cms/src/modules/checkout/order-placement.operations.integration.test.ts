import type { Payload, PayloadRequest } from "payload";

import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";

import { createLocalReq } from "payload";

import type { Customer } from "../../generated/payload-types";

import {
  createFixtureAddress,
  createFixtureCart,
  createFixtureCustomer,
  createFixtureShippingMethod,
  createFixtureVariant,
  customerAssertionHeaders,
  fixtureOperationErrors,
  fixturePlaceOrderErrors,
  fixtureServiceUser,
} from "../../../test/commerce-fixtures";
import { integrationPayload } from "../../../test/integration";

const payload = await integrationPayload();

const operation = undefined as never;

// A free-shipping threshold far above the cart, so a store-wide threshold never applies.
const NEVER_FREE = 100_000_000;

async function serviceReq(database: Payload, customerId: number): Promise<PayloadRequest> {
  const req = await createLocalReq({ context: { skipRevalidate: true, }, }, database);

  req.headers = await customerAssertionHeaders(customerId);
  req.user = fixtureServiceUser() as unknown as PayloadRequest["user"];

  return req;
}

/** A customer with a cart of two 100,000 Toman units: a subtotal of 200,000 Toman. */
async function cartFixture(database: Payload) {
  const variant = await createFixtureVariant(database, { published: true, stockQuantity: 5, });
  const customer = await createFixtureCustomer(database);

  await createFixtureCart(database, { customer, items: [{ quantity: 2, variant, }], });

  return { customer, variant, };
}

async function preview(
  database: Payload,
  input: { addressId?: number; customer: Pick<Customer, "id">; shippingMethodId?: number },
) {
  const { checkoutHandlers } = await import("./order-placement.operations");

  return checkoutHandlers.preview({
    errors: fixtureOperationErrors,
    input: {
      ...(input.addressId === undefined ? {} : { addressId: input.addressId, }),
      customerId: input.customer.id,
      ...(input.shippingMethodId === undefined ? {} : { shippingMethodId: input.shippingMethodId, }),
    },
    operation,
    req: await serviceReq(database, input.customer.id),
  });
}

async function placeOrder(
  database: Payload,
  input: { addressId?: number; customer: Pick<Customer, "id">; expectedTotal: number; shippingMethodId: number },
) {
  const { checkoutHandlers } = await import("./order-placement.operations");

  return checkoutHandlers.placeOrder({
    errors: fixturePlaceOrderErrors,
    input: {
      ...(input.addressId === undefined ? {} : { addressId: input.addressId, }),
      customerId: input.customer.id,
      expectedTotal: input.expectedTotal,
      idempotencyKey: randomUUID(),
      shippingMethodId: input.shippingMethodId,
    },
    operation,
    req: await serviceReq(database, input.customer.id),
  });
}

if (!payload) {
  test.skip("TEST_DATABASE_URL is not set", () => {});
} else {
  test("a method limited to another city is not offered and placing an order with it answers a changed price", async () => {
    const { customer, } = await cartFixture(payload);
    const address = await createFixtureAddress(payload, customer);
    const isfahanOnly = await createFixtureShippingMethod(payload, { cities: ["اصفهان"], });
    const tehranOnly = await createFixtureShippingMethod(payload, { cities: ["تهران"], });

    const result = await preview(payload, { addressId: address.id, customer, });
    const offered = result.availableShippingMethods.map(({ id, }) => id);

    assert.equal(offered.includes(isfahanOnly.id), false);
    assert.equal(offered.includes(tehranOnly.id), true);
    await assert.rejects(
      placeOrder(payload, { addressId: address.id, customer, expectedTotal: 250_000, shippingMethodId: isfahanOnly.id, }),
      { code: "PRICE_CHANGED", status: 409, },
    );
  });

  test("a pay-on-delivery method charges no shipping and records its payment mode in the snapshot", async () => {
    const { customer, } = await cartFixture(payload);
    const address = await createFixtureAddress(payload, customer);
    const method = await createFixtureShippingMethod(payload, {
      freeAbove: NEVER_FREE,
      paymentMode: "pay-on-delivery",
      provider: "courier",
    });

    const summary = await placeOrder(payload, {
      addressId: address.id,
      customer,
      expectedTotal: 200_000,
      shippingMethodId: method.id,
    });
    const order = await payload.findByID({ collection: "orders", depth: 0, id: summary.id, overrideAccess: true, });

    assert.equal(order.shippingAmount, 0);
    assert.equal(order.shippingMethodSnapshot.paymentMode, "pay-on-delivery");
    assert.equal(order.shippingMethodSnapshot.provider, "courier");
  });

  test("a courier priced by zones charges the ring that covers the address point, and is not offered beyond the rings", async () => {
    const { customer, } = await cartFixture(payload);
    // The shop is at 35.7,51.4: the inside point is about 1.1 km north (ring 1), the outside point about 22 km north.
    const inside = await createFixtureAddress(payload, customer, { lat: 35.71, lng: 51.4, });
    const outside = await createFixtureAddress(payload, customer, { lat: 35.9, lng: 51.4, });
    const { cmsEnv, } = await import("@/shared/lib");

    // Customers have a map: without one the panel refuses rings.
    cmsEnv.hasNeshanMap = true;
    const courier = await createFixtureShippingMethod(payload, {
      courierZones: { originLat: 35.7, originLng: 51.4, rings: [{ feeAmount: 40_000, radiusKm: 3, }, { feeAmount: 70_000, radiusKm: 7, }], },
      freeAbove: NEVER_FREE,
      price: 999_999,
    });

    const near = await preview(payload, { addressId: inside.id, customer, shippingMethodId: courier.id, });

    assert.equal(near.availableShippingMethods.some(({ id, }) => id === courier.id), true);
    assert.equal(near.shippingAmount, 40_000);

    const far = await preview(payload, { addressId: outside.id, customer, });

    assert.equal(far.availableShippingMethods.some(({ id, }) => id === courier.id), false);
    assert.equal(far.needsAddressPoint, false);

    const unmarked = await createFixtureAddress(payload, customer);
    const unknown = await preview(payload, { addressId: unmarked.id, customer, });

    assert.equal(unknown.availableShippingMethods.some(({ id, }) => id === courier.id), false);
    assert.equal(unknown.needsAddressPoint, true);
  });

  test("with a 10% exclusive tax the order adds the tax to the total and stores the snapshot", async () => {
    const prior = await payload.findGlobal({ depth: 0, overrideAccess: true, slug: "store-settings", });
    const priorTax = {
      enabled: prior.tax?.enabled ?? false,
      pricesIncludeTax: prior.tax?.pricesIncludeTax ?? false,
      rateBasisPoints: prior.tax?.rateBasisPoints ?? 0,
    };

    await payload.updateGlobal({
      context: { skipRevalidate: true, },
      // A fresh test database has no store-settings row yet, and its store name is required.
      data: { storeName: prior.storeName || "فروشگاه آزمایشی", tax: { enabled: true, pricesIncludeTax: false, rateBasisPoints: 1_000, }, },
      overrideAccess: true,
      slug: "store-settings",
    });

    try {
      const { customer, } = await cartFixture(payload);
      const address = await createFixtureAddress(payload, customer);
      const method = await createFixtureShippingMethod(payload, { freeAbove: NEVER_FREE, price: 50_000, });

      const shown = await preview(payload, { addressId: address.id, customer, shippingMethodId: method.id, });
      const summary = await placeOrder(payload, {
        addressId: address.id,
        customer,
        expectedTotal: shown.finalAmount,
        shippingMethodId: method.id,
      });
      const order = await payload.findByID({ collection: "orders", depth: 0, id: summary.id, overrideAccess: true, });

      assert.deepEqual(
        { finalAmount: shown.finalAmount, taxAmount: shown.taxAmount, taxIncludedInPrices: shown.taxIncludedInPrices, },
        { finalAmount: 270_000, taxAmount: 20_000, taxIncludedInPrices: false, },
      );
      assert.deepEqual(
        { finalAmount: order.finalAmount, shippingAmount: order.shippingAmount, subtotal: order.subtotal, taxAmount: order.taxAmount, },
        { finalAmount: 270_000, shippingAmount: 50_000, subtotal: 200_000, taxAmount: 20_000, },
      );
      assert.deepEqual(
        { pricesIncludeTax: order.taxSnapshot?.pricesIncludeTax, rateBasisPoints: order.taxSnapshot?.rateBasisPoints, },
        { pricesIncludeTax: false, rateBasisPoints: 1_000, },
      );
    } finally {
      await payload.updateGlobal({
        context: { skipRevalidate: true, },
        data: { tax: priorTax, },
        overrideAccess: true,
        slug: "store-settings",
      });
    }
  });

  test("a preview without an address id selects the default address", async () => {
    const { customer, } = await cartFixture(payload);
    const defaultAddress = await createFixtureAddress(payload, customer, { isDefault: true, });
    const newer = await createFixtureAddress(payload, customer);

    const result = await preview(payload, { customer, });

    assert.equal(result.selectedAddressId, defaultAddress.id);
    assert.deepEqual(new Set(result.addresses.map(({ id, }) => id)), new Set([defaultAddress.id, newer.id]));
  });

  test("a preview for a customer without an address answers with empty lists and the cart totals", async () => {
    const { customer, } = await cartFixture(payload);

    const result = await preview(payload, { customer, });

    assert.deepEqual(
      {
        addresses: result.addresses,
        availableShippingMethods: result.availableShippingMethods,
        selectedAddressId: result.selectedAddressId,
        selectedShippingMethodId: result.selectedShippingMethodId,
        shippingAmount: result.shippingAmount,
        subtotal: result.subtotal,
      },
      {
        addresses: [],
        availableShippingMethods: [],
        selectedAddressId: null,
        selectedShippingMethodId: null,
        shippingAmount: 0,
        subtotal: 200_000,
      },
    );
  });

  test("a pickup is offered without an address, chosen by nobody but the customer, and ordered without one", async () => {
    const { customer, } = await cartFixture(payload);
    const pickup = await createFixtureShippingMethod(payload, { price: 0, provider: "pickup", title: "تحویل حضوری", });

    try {
      const start = await preview(payload, { customer, });

      assert.deepEqual(start.availableShippingMethods.map(({ id, }) => id), [pickup.id]);
      assert.equal(start.selectedShippingMethodId, null);
      const chosen = await preview(payload, { customer, shippingMethodId: pickup.id, });

      assert.deepEqual([chosen.selectedShippingMethodId, chosen.finalAmount], [pickup.id, 200_000]);
      const summary = await placeOrder(payload, { customer, expectedTotal: 200_000, shippingMethodId: pickup.id, });
      const { orderHandlers, } = await import("../orders/order.operations");
      const detail = await orderHandlers.getForCustomer({
        errors: fixtureOperationErrors,
        input: { customerId: customer.id, orderId: summary.id, },
        operation,
        req: await serviceReq(payload, customer.id),
      });

      assert.equal(summary.isPickup, true);
      assert.deepEqual([detail.address, detail.isPickup], [null, true]);
      // The stored order is saved again by every step of the staff, so the missing address must stay valid.
      await payload.update({ collection: "orders", data: { customerNote: "عصر می‌آیم.", }, id: Number(summary.id), overrideAccess: true, });
    } finally {
      await payload.update({ collection: "shipping-methods", context: { skipRevalidate: true, }, data: { active: false, }, id: pickup.id, overrideAccess: true, });
    }
  });

  test("a pickup keeps no address, even one that was sent with it", async () => {
    const { customer, } = await cartFixture(payload);
    const address = await createFixtureAddress(payload, customer);
    const pickup = await createFixtureShippingMethod(payload, { price: 0, provider: "pickup", title: "تحویل حضوری", });

    try {
      const summary = await placeOrder(payload, { addressId: address.id, customer, expectedTotal: 200_000, shippingMethodId: pickup.id, });
      const order = await payload.findByID({ collection: "orders", depth: 0, id: Number(summary.id), overrideAccess: true, });

      assert.equal(order.shippingAddressSnapshot?.recipientPhone ?? null, null);
    } finally {
      await payload.update({ collection: "shipping-methods", context: { skipRevalidate: true, }, data: { active: false, }, id: pickup.id, overrideAccess: true, });
    }
  });

  test("a customer without a name sees the totals, but places no order", async () => {
    const { customer, } = await cartFixture(payload);
    const address = await createFixtureAddress(payload, customer);
    const method = await createFixtureShippingMethod(payload);

    await payload.update({ collection: "customers", context: { skipRevalidate: true, }, data: { firstName: null, lastName: null, }, id: customer.id, overrideAccess: true, });
    assert.equal((await preview(payload, { addressId: address.id, customer, })).subtotal, 200_000);
    await assert.rejects(
      placeOrder(payload, { addressId: address.id, customer, expectedTotal: 250_000, shippingMethodId: method.id, }),
      { code: "CONFLICT", status: 409, },
    );
  });

  test("a method that delivers needs an address", async () => {
    const { customer, } = await cartFixture(payload);
    const method = await createFixtureShippingMethod(payload);

    await assert.rejects(placeOrder(payload, { customer, expectedTotal: 250_000, shippingMethodId: method.id, }));
  });

  test("a method for some cities serves an address there, in any spelling, and no other", async () => {
    const { customer, } = await cartFixture(payload);
    const near = await createFixtureShippingMethod(payload, { cities: ["اسلام‌شهر"], });
    const inside = await createFixtureAddress(payload, customer, { city: "اسلام شهر، واوان", });
    const outside = await createFixtureAddress(payload, customer, { city: "ورامین", });
    const offers = async (addressId: number) =>
      (await preview(payload, { addressId, customer, })).availableShippingMethods.some(({ id, }) => id === near.id);

    assert.deepEqual([await offers(inside.id), await offers(outside.id)], [true, false]);
  });
}
