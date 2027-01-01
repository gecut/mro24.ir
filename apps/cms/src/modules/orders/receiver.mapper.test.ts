import assert from "node:assert/strict";
import test from "node:test";

import type { Order } from "../../generated/payload-types";

import { staffReceiver } from "./receiver.mapper";

const snapshot = {
  addressLine: "خیابان آزادی",
  city: "ری",
  plaque: "12",
  postalCode: "1234567890",
  province: "تهران",
  recipientFirstName: "سارا",
  recipientLastName: "احمدی",
  recipientPhone: "+989120000000",
  unit: "3",
} satisfies Order["shippingAddressSnapshot"];

const buyer: Order["customerSnapshot"] = { firstName: "علی", lastName: "محمدی", phone: "+989121111111", };
const receiverOf = (address: Order["shippingAddressSnapshot"]) =>
  staffReceiver({ customerSnapshot: buyer, shippingAddressSnapshot: address, });

test("the receiver has the whole address in one line, from the province to the unit", () => {
  assert.deepEqual(receiverOf(snapshot), {
    address: "تهران، ری، خیابان آزادی، پلاک 12، واحد 3",
    mobile: "+989120000000",
    name: "سارا احمدی",
    position: null,
    postalCode: "1234567890",
  });
});

test("a name without a last name ends without a space, and a blank name is empty", () => {
  assert.equal(receiverOf({ ...snapshot, recipientLastName: "", }).name, "سارا");
  assert.equal(receiverOf({ ...snapshot, recipientFirstName: " ", recipientLastName: " ", }).name, "");
});

test("an address without a unit ends with the plaque", () => {
  assert.equal(receiverOf({ ...snapshot, unit: null, }).address, "تهران، ری، خیابان آزادی، پلاک 12");
});

test("a pickup is taken by the buyer and has no address", () => {
  assert.deepEqual(receiverOf(undefined), { address: null, mobile: "+989121111111", name: "علی محمدی", position: null, postalCode: null, });
});
