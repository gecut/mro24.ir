import assert from "node:assert/strict";
import test from "node:test";

import * as z from "zod";

import { orderDetailSchema } from "../orders/index";
import { cmsOperations } from "./cms.contract";

const storedAddress = {
  addressLine: "خیابان آزادی",
  city: "تهران، سعادت‌آباد",
  id: 7,
  isDefault: true,
  label: null,
  position: { lat: 35.6997, lng: 51.338, },
};

const orderAddress = {
  addressLine: "خیابان آزادی",
  city: "تهران، سعادت‌آباد",
  phone: "+989121234567",
  plaque: null,
  position: null,
  postalCode: "1234567890",
  province: null,
  receiverName: "علی رضایی",
  unit: null,
};

test("the order detail address encodes a stored address unchanged", async () => {
  assert.deepEqual(await z.encodeAsync(orderDetailSchema.shape.address, orderAddress), orderAddress);
});

test("the CMS address outputs encode a stored address unchanged", async () => {
  const { createAddress, listAddresses, updateAddress, } = cmsOperations.customers;

  assert.deepEqual(await z.encodeAsync(createAddress.output, storedAddress), storedAddress);
  assert.deepEqual(await z.encodeAsync(updateAddress.output, storedAddress), storedAddress);
  assert.deepEqual(await z.encodeAsync(listAddresses.output, [storedAddress]), [storedAddress]);
});

test("the address output rejects a phone or postal code that is not canonical", () => {
  const schema = orderDetailSchema.shape.address;

  assert.equal(schema.safeParse({ ...orderAddress, phone: "09121234567", }).success, false);
  assert.equal(schema.safeParse({ ...orderAddress, postalCode: "۱۲۳۴۵۶۷۸۹۰", }).success, false);
});
