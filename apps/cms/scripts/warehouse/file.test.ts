import assert from "node:assert/strict";
import test from "node:test";

import { readWarehouseRows } from "./columns";
import { readSheet } from "./workbook";
import { PRIVATE_PRICE, warehouseFile, workbookOf } from "./workbook-fixture";

test("the cells of a workbook keep their column, also beside an empty one", () => {
  const [first, second] = readSheet(workbookOf([["نام", "a & b"], ["", " <c> "]]));

  assert.deepEqual([...first ?? []], [["A", "نام"], ["B", "a & b"]]);
  assert.deepEqual([...second ?? []], [["A", ""], ["B", " <c> "]]);
});

test("a file that is no workbook is refused", () => {
  assert.throws(() => readSheet(Buffer.from("کد,نام\n1,شیر")), /no \.xlsx workbook/u);
});

test("the columns are found by their title, and no other column is read", () => {
  const rows = readWarehouseRows(readSheet(warehouseFile([{ barcode: "6260", name: "شیر", price: "1000", sku: "12", stock: "-3", }])));

  assert.deepEqual(rows, [{
    barcodes: "6260", group: "لبنیات", line: 2, name: "شیر", price: "1000", sku: "12", stock: "-3", unit: "عدد",
  }]);
  assert.ok(!JSON.stringify(rows).includes(PRIVATE_PRICE));
});

test("a missing or a repeated column stops the run", () => {
  assert.throws(() => readWarehouseRows(readSheet(workbookOf([["کد", "نام"]]))), /«بارکد» once; it does so 0 times/u);
  assert.throws(
    () => readWarehouseRows(readSheet(workbookOf([["کد", "گروه", "نام", "واحد اصلی", "موجودی", "بارکد", "قیمت فروش", "کد"]]))),
    /«کد» once; it does so 2 times/u,
  );
});
