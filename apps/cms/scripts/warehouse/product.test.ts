import assert from "node:assert/strict";
import test from "node:test";

import type { WarehouseRow } from "./columns";

import { proposeBrands } from "./brand-proposals";
import { netContentOf } from "./net-content";
import { toWarehouseProduct } from "./product";

const row: WarehouseRow = {
  barcodes: "", group: "لبنیات", line: 2, name: "کاله شیر ۱ لیتری", price: "500000", sku: "12", stock: "4", unit: "عدد",
};
const product = (changes: Partial<WarehouseRow>) => {
  const read = toWarehouseProduct({ ...row, ...changes, });

  assert.ok(read);

  return read;
};

test("a price in Rial becomes a whole number of Toman", () => {
  assert.equal(product({ price: "500000", }).price, 50_000);
  assert.equal(product({ price: "15375", }).price, 1_538);
  assert.equal(product({ price: "۱٬۰۰۰", }).price, 100);
});

test("a price below 1,000 Rial, an empty one and a text are no price", () => {
  for (const price of ["999", "0", "", "نامشخص", "-5000"]) assert.equal(product({ price, }).price, null, price);
});

test("a stock below zero is kept for the report; one that is no whole number makes the row unreadable", () => {
  assert.equal(product({ stock: "-7", }).stockInFile, -7);
  assert.equal(product({ stock: "3.00", }).stockInFile, 3);
  assert.equal(toWarehouseProduct({ ...row, stock: "2.5", }), null);
  assert.equal(toWarehouseProduct({ ...row, sku: " ", }), null);
});

test("barcodes are split, cleaned and kept once; one bad fragment refuses them all", () => {
  assert.deepEqual(product({ barcodes: "6260010507713-۶۲۶۰۰۱۰۵۰۷۷۲۰-6260010507713-", }).barcodes, ["6260010507713", "6260010507720"]);
  const bad = product({ barcodes: "6260010507713-گم شده", });

  assert.deepEqual([bad.barcodes, bad.hasBadBarcode], [[], true]);
  assert.equal(product({ barcodes: "", }).hasBadBarcode, false);
});

test("the title is clean Persian and the source keeps the words of the warehouse", () => {
  const read = product({ group: "ترشيجات و مربا", name: " كاله  شير 1.5 ليتري ", });

  assert.equal(read.title, "کاله شیر ۱.۵ لیتری");
  assert.equal(read.slug, "کاله-شیر-1-5-لیتری");
  assert.equal(read.category, "چاشنی، ترشی و مربا");
  assert.deepEqual(read.source, { group: "ترشيجات و مربا", name: "كاله  شير 1.5 ليتري", unit: "عدد", });
});

test("a restricted, a vague and an unknown group get no category", () => {
  for (const group of ["دخانیات", "متفرقه", "گروه تازه"]) assert.equal(product({ group, }).category, null, group);
});

test("the model is named after the net content when the name states exactly one", () => {
  assert.equal(netContentOf("گلستان چای 1/5 کیلویی"), "۱.۵ کیلوگرم");
  assert.equal(netContentOf("بیول کرم ۲۵۰میل"), "۲۵۰ میلی‌لیتر");
  assert.equal(netContentOf("تیمز قهوه فوری ۴۰ عددی"), "۴۰ عدد");
  assert.equal(netContentOf("هات چاکلت ۲۰ عددی ۵۰۰ گرم"), "۵۰۰ گرم");
  assert.equal(netContentOf("کالباس ۹۰ درصد"), null);
  assert.equal(netContentOf("شکلات ۲*۱۰۰ گرم"), null);
  assert.equal(netContentOf("پک ۱ لیتری و ۵۰۰ گرم"), null);
  assert.equal(product({ name: "لواشک رول", }).variantTitle, "عددی");
});

test("words that lead many names are proposed as brands, with a second word that always follows", () => {
  const names = [
    ...["شیر", "ماست", "پنیر", "دوغ", "خامه"].map((goods) => `کاله ${goods}`),
    ...["ساده", "لیمویی", "سرکه", "پیاز", "کچاپ"].map((taste) => `چی توز چیپس ${taste}`),
    ...["میهن", "پگاه", "رامک", "دامداران"].map((brand) => `${brand} شیر`),
    "شیر", "شیر",
  ];

  assert.deepEqual(proposeBrands(names), [{ count: 5, name: "چی توز", }, { count: 5, name: "کاله", }]);
});
