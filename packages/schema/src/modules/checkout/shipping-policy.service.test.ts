import assert from "node:assert/strict";
import test from "node:test";

import {
  availableShippingMethods,
  courierRingFee,
  deliveryArea,
  freeShippingGap,
  needsAddressPoint,
  resolveProvinceCode,
  type ShippingContext,
  shippingCost,
  type ShippingRule,
} from "./shipping-policy.service";

const rule: ShippingRule = {
  active: true,
  cities: [],
  courierZones: null,
  freeAbove: null,
  id: 1,
  maximumOrderAmount: null,
  minimumItemCount: null,
  minimumOrderAmount: null,
  paymentMode: "prepaid",
  price: 50_000,
  provider: "courier",
  provinces: [],
  sortOrder: 0,
};

const context: ShippingContext = {
  city: null,
  discountedSubtotal: 200_000,
  globalFreeThreshold: null,
  hasAddress: true,
  itemCount: 1,
  point: null,
  provinceCode: null,
};

// Shop at Tehran; a point ~1.1 km north is within a 2 km ring, ~2.3 km north is within 5 km only.
const zones = {
  originLat: 35.7,
  originLng: 51.4,
  rings: [
    { feeAmount: 40_000, radiusKm: 2 },
    { feeAmount: 70_000, radiusKm: 5 },
  ],
};
const near = { lat: 35.71, lng: 51.4 };
const mid = { lat: 35.72, lng: 51.4 };
const far = { lat: 35.8, lng: 51.4 };

const ids = (methods: ShippingRule[]) => methods.map((method) => method.id);

test("a province typed with Arabic letters and double spaces resolves to the same code", () => {
  assert.equal(resolveProvinceCode("آذربایجان شرقی"), "east-azerbaijan");
  assert.equal(resolveProvinceCode(" آذربايجان  شرقي "), "east-azerbaijan");
  assert.equal(resolveProvinceCode("ناکجا"), null);
});

test("a province written with a leading «استان» word resolves", () => {
  assert.equal(resolveProvinceCode("استان تهران"), "tehran");
});

test("a method limited to a province is offered there and nowhere else", () => {
  const limited: ShippingRule = { ...rule, id: 2, provinces: ["tehran"] };
  assert.deepEqual(ids(availableShippingMethods([limited], { ...context, provinceCode: "tehran" })), [2]);
  assert.deepEqual(ids(availableShippingMethods([limited], { ...context, provinceCode: "east-azerbaijan" })), []);
});

test("an unresolved province keeps only methods without a province list", () => {
  const limited: ShippingRule = { ...rule, id: 2, provinces: ["tehran"] };
  const open = { ...rule, id: 3 };
  assert.deepEqual(ids(availableShippingMethods([limited, open], { ...context, provinceCode: null })), [3]);
});

test("inactive methods are not offered", () => {
  assert.deepEqual(ids(availableShippingMethods([{ ...rule, active: false }], context)), []);
});

test("methods are sorted by sortOrder, then id", () => {
  const methods = [
    { ...rule, id: 5, sortOrder: 2 },
    { ...rule, id: 4, sortOrder: 1 },
    { ...rule, id: 3, sortOrder: 2 },
  ];
  assert.deepEqual(ids(availableShippingMethods(methods, context)), [4, 3, 5]);
});

test("amount and item-count limits are inclusive", () => {
  const limited = {
    ...rule,
    maximumOrderAmount: 500_000,
    minimumItemCount: 12,
    minimumOrderAmount: 100_000,
  };
  const offered = (discountedSubtotal: number, itemCount: number) =>
    ids(availableShippingMethods([limited], { ...context, discountedSubtotal, itemCount }));

  assert.deepEqual(offered(100_000, 12), [1]);
  assert.deepEqual(offered(500_000, 12), [1]);
  assert.deepEqual(offered(99_999, 12), []);
  assert.deepEqual(offered(500_001, 12), []);
  assert.deepEqual(offered(200_000, 11), []);
});

test("pay-on-delivery adds nothing to the order", () => {
  const method = { ...rule, freeAbove: 1_000_000, paymentMode: "pay-on-delivery" as const, price: 80_000 };
  assert.equal(shippingCost(method, context), 0);
  assert.equal(freeShippingGap(method, context), null);
});

test("without any threshold the price applies and there is no gap", () => {
  assert.equal(shippingCost({ ...rule, price: 60_000 }, context), 60_000);
  assert.equal(freeShippingGap(rule, context), null);
});

test("the method threshold overrides the global one", () => {
  const context: ShippingContext = {
    city: null, discountedSubtotal: 900_000, globalFreeThreshold: 500_000, hasAddress: true, itemCount: 1, point: null, provinceCode: null,
  };
  assert.equal(shippingCost({ ...rule, freeAbove: 1_000_000, price: 60_000 }, context), 60_000);
  assert.equal(shippingCost({ ...rule, freeAbove: null, price: 60_000 }, context), 0);
  assert.equal(freeShippingGap({ ...rule, freeAbove: 1_000_000 }, context), 100_000);
  assert.equal(freeShippingGap({ ...rule, freeAbove: null }, context), 0);
});

test("reaching the threshold exactly makes shipping free", () => {
  const atThreshold = { ...context, discountedSubtotal: 1_000_000 };
  assert.equal(shippingCost({ ...rule, freeAbove: 1_000_000, price: 60_000 }, atThreshold), 0);
});

test("a threshold of 0 makes shipping always free, on the method or globally", () => {
  const empty = { ...context, discountedSubtotal: 0 };
  assert.equal(shippingCost({ ...rule, freeAbove: 0, price: 60_000 }, empty), 0);
  assert.equal(freeShippingGap({ ...rule, freeAbove: 0 }, empty), 0);
  assert.equal(shippingCost({ ...rule, price: 60_000 }, { ...empty, globalFreeThreshold: 0 }), 0);
  assert.equal(freeShippingGap(rule, { ...empty, globalFreeThreshold: 0 }), 0);
});

test("a method limited to cities is offered there, however the customer types the name", () => {
  const limited: ShippingRule = { ...rule, cities: ["اسلام‌شهر", "کرج"], };
  const offered = (city: string | null) => ids(availableShippingMethods([limited], { ...context, city, }));

  assert.deepEqual(offered("كرج"), [1]);
  assert.deepEqual(offered("اسلام شهر"), [1]);
  assert.deepEqual(offered("تهران"), []);
  assert.deepEqual(offered(null), []);
});

test("a method limited to a province and to cities needs both", () => {
  const limited: ShippingRule = { ...rule, cities: ["کرج"], provinces: ["alborz"], };

  assert.deepEqual(ids(availableShippingMethods([limited], { ...context, city: "کرج", provinceCode: "alborz", })), [1]);
  assert.deepEqual(ids(availableShippingMethods([limited], { ...context, city: "کرج", provinceCode: "tehran", })), []);
});

test("without an address only a pickup is offered, and its area counts for nothing", () => {
  const pickup: ShippingRule = { ...rule, cities: ["کرج"], id: 2, provider: "pickup", provinces: ["alborz"], };
  const nowhere: ShippingContext = { ...context, hasAddress: false, };

  assert.deepEqual(ids(availableShippingMethods([rule, pickup], nowhere)), [2]);
  assert.deepEqual(ids(availableShippingMethods([rule, pickup], { ...context, city: "تهران", provinceCode: "tehran", })), [1, 2]);
  // The limits of the order itself still hold.
  assert.deepEqual(ids(availableShippingMethods([{ ...pickup, minimumOrderAmount: 900_000, }], nowhere)), []);
});

test("the delivery area is the cities of the active deliveries", () => {
  const courier: ShippingRule = { ...rule, cities: ["کرج", "تهران"], };
  const second: ShippingRule = { ...rule, cities: ["كرج", "اسلام‌شهر"], id: 2, };

  assert.deepEqual(deliveryArea([courier, second]), { cities: ["اسلام‌شهر", "تهران", "کرج"], isClosed: true, });
  assert.deepEqual(deliveryArea([courier, { ...rule, id: 3, }])?.isClosed, false);
});

test("no limited delivery leaves no area: an inactive one and a pickup count for nothing", () => {
  assert.equal(deliveryArea([]), null);
  assert.equal(deliveryArea([rule]), null);
  assert.equal(deliveryArea([rule, { ...rule, active: false, cities: ["کرج"], }, { ...rule, cities: ["کرج"], provider: "pickup", }]), null);
});

test("courierRingFee returns the smallest covering ring, or null beyond the last ring", () => {
  assert.equal(courierRingFee(zones, near), 40_000);
  assert.equal(courierRingFee(zones, mid), 70_000);
  assert.equal(courierRingFee(zones, far), null);
});

test("a zoned courier is offered only when the address point falls in a ring", () => {
  const zoned: ShippingRule = { ...rule, courierZones: zones, price: 0 };

  assert.deepEqual(ids(availableShippingMethods([zoned], { ...context, point: near })), [1]);
  assert.deepEqual(ids(availableShippingMethods([zoned], { ...context, point: far })), []);
  assert.deepEqual(ids(availableShippingMethods([zoned], { ...context, point: null })), []);
});

test("a zoned courier ignores its city and province list and uses the point instead", () => {
  const zoned: ShippingRule = { ...rule, cities: ["کرج"], courierZones: zones, provinces: ["alborz"] };

  assert.deepEqual(ids(availableShippingMethods([zoned], { ...context, city: "تهران", point: near, provinceCode: "tehran" })), [1]);
});

test("a zoned courier charges the fee of the ring the point falls in", () => {
  const zoned: ShippingRule = { ...rule, courierZones: zones, price: 999_999 };

  assert.equal(shippingCost(zoned, { ...context, point: near }), 40_000);
  assert.equal(shippingCost(zoned, { ...context, point: mid }), 70_000);
});

test("the free-above rule still zeroes a zoned courier fee", () => {
  const zoned: ShippingRule = { ...rule, courierZones: zones, freeAbove: 100_000 };

  assert.equal(shippingCost(zoned, { ...context, discountedSubtotal: 150_000, point: near }), 0);
  assert.equal(shippingCost(zoned, { ...context, discountedSubtotal: 50_000, point: near }), 40_000);
});

test("rings that stay on a method after it became a pickup charge nothing", () => {
  const pickup: ShippingRule = { ...rule, courierZones: zones, price: 0, provider: "pickup" };

  assert.equal(shippingCost(pickup, { ...context, point: near }), 0);
  assert.deepEqual(ids(availableShippingMethods([pickup], { ...context, point: far })), [1]);
});

test("a city list behind the rings closes no city", () => {
  assert.equal(deliveryArea([{ ...rule, cities: ["کرج"], courierZones: zones }]), null);
});

test("only an address without a point waits for one, and only while a courier with rings fits the order", () => {
  const zoned: ShippingRule = { ...rule, courierZones: zones };

  assert.equal(needsAddressPoint([zoned], context), true);
  assert.equal(needsAddressPoint([zoned], { ...context, point: far }), false);
  assert.equal(needsAddressPoint([zoned], { ...context, hasAddress: false }), false);
  assert.equal(needsAddressPoint([rule], context), false);
  assert.equal(needsAddressPoint([{ ...zoned, active: false }], context), false);
  assert.equal(needsAddressPoint([{ ...zoned, minimumOrderAmount: 900_000 }], context), false);
});
