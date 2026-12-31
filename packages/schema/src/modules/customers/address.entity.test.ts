import assert from "node:assert/strict";
import test from "node:test";

import {
  addressEntity,
  addressPositionSchema,
  addressSnapshotSchema,
  createAddressInput
} from "./address.entity";

const validSnapshot = {
  recipientFirstName: "علی",
  recipientLastName: "محمدی",
  recipientPhone: "+989123456789",
  province: "تهران",
  city: "تهران",
  postalCode: "1234567890",
  addressLine: "خیابان آزادی",
  plaque: "14",
  unit: null,
  lat: null,
  lng: null,
};

function rejectsSnapshot (patch: Record<string, unknown>): boolean {
  return !addressSnapshotSchema.safeParse({ ...validSnapshot, ...patch, }).success;
}

test("a valid address snapshot parses", () => {
  assert.equal(addressSnapshotSchema.safeParse(validSnapshot).success, true);
});

test("a 101-character recipient first name fails", () => {
  assert.equal(rejectsSnapshot({ recipientFirstName: "ا".repeat(101), }), true);
});

test("a 100-character recipient first name parses", () => {
  assert.equal(rejectsSnapshot({ recipientFirstName: "ا".repeat(100), }), false);
});

test("a 101-character recipient last name fails", () => {
  assert.equal(rejectsSnapshot({ recipientLastName: "ا".repeat(101), }), true);
});

test("an empty recipient first name fails after trimming", () => {
  assert.equal(rejectsSnapshot({ recipientFirstName: "   ", }), true);
});

test("a 101-character city fails", () => {
  assert.equal(rejectsSnapshot({ city: "ا".repeat(101), }), true);
});

test("an empty city fails after trimming", () => {
  assert.equal(rejectsSnapshot({ city: "  ", }), true);
});

test("a 4-character address line fails", () => {
  assert.equal(rejectsSnapshot({ addressLine: "abcd", }), true);
});

test("a 5-character address line parses", () => {
  assert.equal(rejectsSnapshot({ addressLine: "abcde", }), false);
});

test("a 501-character address line fails", () => {
  assert.equal(rejectsSnapshot({ addressLine: "ا".repeat(501), }), true);
});

test("a 21-character plaque fails", () => {
  assert.equal(rejectsSnapshot({ plaque: "1".repeat(21), }), true);
});

test("the province, the postal code and the plaque may be empty", () => {
  assert.equal(rejectsSnapshot({ plaque: null, postalCode: null, province: null, }), false);
});

test("a 101-character address label fails", () => {
  assert.equal(addressEntity.fields.label.schema.safeParse("ا".repeat(101)).success, false);
});

test("the create input takes the three fields of the form", () => {
  const form = { addressLine: "خیابان آزادی، پلاک ۱۴", city: "تهران، سعادت‌آباد", customer: 1, };

  assert.equal(createAddressInput.safeParse({ ...form, label: "منزل", }).success, true);
  assert.equal(createAddressInput.safeParse(form).success, true);
  assert.equal(createAddressInput.safeParse({ ...form, addressLine: "abcd", }).success, false);
  assert.equal(createAddressInput.safeParse({ ...form, city: " ", }).success, false);
});

test("a snapshot keeps the point on the map, and an address without one is fine", () => {
  assert.equal(rejectsSnapshot({ lat: 35.6997, lng: 51.338, }), false);
  assert.equal(rejectsSnapshot({ lat: null, lng: null, }), false);
});

test("a point outside Iran is refused, also one with swapped numbers", () => {
  assert.equal(addressPositionSchema.safeParse({ lat: 35.6997, lng: 51.338, }).success, true);
  for (const position of [{ lat: 51.338, lng: 35.6997, }, { lat: 0, lng: 0, }, { lat: 35.6997, }]) {
    assert.equal(addressPositionSchema.safeParse(position).success, false, JSON.stringify(position));
  }
});
