import assert from "node:assert/strict";
import test from "node:test";

import { barcodeListField } from "./barcode-list.util";

const { schema, } = barcodeListField();

test("a barcode is stored with Latin digits, without spaces and invisible marks", () => {
  assert.deepEqual(schema.parse(["۶۲۶۰۰۰۱۲۳۴۵۶۷", " 6260 0012 34568 ", "\u200E62600099"]), ["6260001234567", "6260001234568", "62600099"]);
});

test("a repeated barcode is stored once", () => {
  assert.deepEqual(schema.parse(["6260001234567", "۶۲۶۰۰۰۱۲۳۴۵۶۷"]), ["6260001234567"]);
});

test("a text that is no barcode is refused", () => {
  for (const barcode of ["", "1234567", "12345678901234567", "6260-0012345", "626000123456A"]) {
    assert.equal(schema.safeParse([barcode]).success, false, barcode);
  }
});

test("a variant may have no barcode", () => {
  assert.equal(schema.safeParse(null).success, true);
  assert.deepEqual(schema.parse([]), []);
});
