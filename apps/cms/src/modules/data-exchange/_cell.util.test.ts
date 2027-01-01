import assert from "node:assert/strict";
import test from "node:test";

import type { CellValue, Column } from "./dataset.types";

import { formatCell, parseCell, storedValue } from "./_cell.util";

const text: Column = { heading: "نام", kind: "text", maxLength: 20, path: "title" };
const price: Column = { heading: "قیمت", kind: "number", minimum: 0, path: "price", required: true };
const time: Column = { heading: "شروع", kind: "time", path: "saleFrom" };
const barcodes: Column = { heading: "بارکدها", kind: "barcodes", path: "barcodes" };
const links: Column = { heading: "دسته‌بندی‌ها", kind: "links", path: "categories", to: "categories" };
const status: Column = { heading: "وضعیت", kind: "choice", options: { draft: "پیش‌نویس", published: "منتشرشده" }, path: "status" };
const active: Column = { heading: "فعال", kind: "switch", path: "active" };

const valueOf = (column: Column, cell: string) => {
  const parsed = parseCell(column, cell);

  return "value" in parsed ? parsed.value : { problem: parsed.problem };
};

test("every value comes back from its cell as it was", () => {
  const values: [Column, CellValue][] = [
    [text, "شیر «کم‌چرب», ۱ لیتر"],
    [text, "=1+1"],
    [text, "'quoted"],
    [text, "0012"],
    [text, "MAR12"],
    [text, null],
    [price, 1_250_000],
    [time, "2026-12-28T06:30:00.000Z"],
    [barcodes, ["6260001112223", "00012345"]],
    [links, ["dairy", "لبنیات"]],
    [status, "published"],
    [active, false],
  ];

  for (const [column, value] of values) assert.deepEqual(valueOf(column, formatCell(column, value)), value);
});

test("what a spreadsheet would run or rewrite carries a mark", () => {
  assert.equal(formatCell(text, "=HYPERLINK(1)"), "'=HYPERLINK(1)");
  assert.equal(formatCell(barcodes, ["6260001112223"]), "'6260001112223");
  assert.equal(formatCell(text, "1e5"), "'1e5");
  assert.equal(formatCell(text, "شیر"), "شیر");
});

test("a time is a Jalali one on the Tehran clock", () => {
  assert.equal(formatCell(time, "2026-12-28T06:30:00.000Z"), "۱۴۰۵/۱۰/۰۷ ۱۰:۰۰");
  assert.equal(valueOf(time, "1405/10/7 10:00"), "2026-12-28T06:30:00.000Z");
  assert.ok("problem" in parseCell(time, "1405/13/01 10:00"));
});

test("a number may have Persian digits and separators, and nothing else", () => {
  assert.equal(valueOf(price, "۱٬۲۵۰٬۰۰۰"), 1_250_000);
  assert.equal(valueOf(price, "1,250,000"), 1_250_000);
  for (const cell of ["", "-1", "12.5", "رایگان", "1E+06"]) assert.ok("problem" in parseCell(price, cell), cell);
});

test("a number that the spreadsheet shortened is refused", () => {
  assert.ok("problem" in parseCell(barcodes, "6.26E+12"));
  assert.ok("problem" in parseCell(text, "6.26E+12"));
});

test("an unknown word, a wrong barcode and a long text are refused", () => {
  assert.ok("problem" in parseCell(status, "منتشر"));
  assert.ok("problem" in parseCell(active, "yes"));
  assert.ok("problem" in parseCell(barcodes, "123"));
  assert.ok("problem" in parseCell(text, "ا".repeat(21)));
});

test("a stored value loses only what a file cannot say", () => {
  assert.equal(storedValue(time, "2026-12-28T06:30:12.345Z"), "2026-12-28T06:30:00.000Z");
  assert.equal(storedValue(links, []), null);
  assert.equal(storedValue({ heading: "برند", kind: "link", path: "brand", to: "brands" }, { id: 1, slug: "kalleh" }), "kalleh");
});
