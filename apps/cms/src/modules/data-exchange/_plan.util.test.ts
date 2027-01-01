import assert from "node:assert/strict";
import test from "node:test";

import type { RecordValues } from "./dataset.types";

import { formatCell } from "./_cell.util";
import { datasets, VERSION_HEADING } from "./_datasets.constants";
import { headingProblem, type Importable, planImport, toSheetRows } from "./_plan.util";
import { parseSheet } from "./_sheet.util";
import { toVersion } from "./_version.util";

const variants = datasets["product-variants"] as Importable;
const products = datasets.products as Importable;

const milk: RecordValues = {
  active: true,
  barcodes: ["6260001112223"],
  price: 50_000,
  product: "milk",
  "product.title": "شیر",
  saleFrom: null,
  salePrice: null,
  saleUntil: null,
  sku: "MILK-1",
  stockQuantity: 10,
  title: "یک لیتری",
};

/** The file that an export of these entries gives, with the cells that a person changed. */
function fileOf(dataset: Importable, records: Map<number, RecordValues>, edits: Record<string, string>[] = []) {
  const headings = [...dataset.columns.map(({ heading }) => heading), VERSION_HEADING];
  const rows = [...records].map(([id, values], index) => ({
    ...Object.fromEntries(dataset.columns.map((column) => [column.heading, formatCell(column, values[column.path] ?? null)])),
    [VERSION_HEADING]: toVersion(id, dataset.columns, values),
    ...edits[index],
  }));
  const extra = edits.slice(records.size);

  return { headings, rows: [...rows, ...extra].map((row, index) => ({
    cells: headings.map((heading) => (row as Record<string, string>)[heading] ?? ""),
    row: index + 2,
  })) };
}

const plan = (
  dataset: Importable,
  exported: Map<number, RecordValues>,
  edits: Record<string, string>[],
  now = exported,
  takenKeys: string[] = [],
) => planImport(toSheetRows(fileOf(dataset, exported, edits), dataset), dataset, { records: now, takenKeys: new Set(takenKeys) });

const PRICE = "قیمت فروش (تومان)";
const records = new Map([[7, milk]]);

test("a file that nobody touched changes nothing", () => {
  assert.deepEqual(plan(variants, records, []), { problems: [], rows: [], unchanged: 1 });
});

test("only the changed cell is written", () => {
  const { problems, rows } = plan(variants, records, [{ [PRICE]: "60,000" }]);

  assert.deepEqual(problems, []);
  assert.deepEqual(rows.map(({ changes, id, values }) => ({ changes, id, values })), [{
    changes: [{ column: PRICE, from: "50000", to: "60000" }],
    id: 7,
    values: { price: 60_000 },
  }]);
});

test("a stock that sold since the export stays, and a change of the same cell is refused", () => {
  const sold = new Map([[7, { ...milk, stockQuantity: 4 }]]);

  assert.deepEqual(plan(variants, records, [{ [PRICE]: "60000" }], sold).rows[0]?.values, { price: 60_000 });
  const clash = plan(variants, records, [{ موجودی: "20" }], sold);

  assert.equal(clash.rows.length, 0);
  assert.match(clash.problems[0]?.message ?? "", /حالا «4» است/u);
});

test("the code of an entry cannot change, and a broken version is no new entry", () => {
  assert.equal(plan(variants, records, [{ "کد انبار": "MILK-2" }]).problems.length, 1);
  assert.match(plan(variants, records, [{ [VERSION_HEADING]: "7-abc" }]).problems[0]?.message ?? "", /خراب/u);
});

test("an entry that is gone, and a row that stands twice, are refused", () => {
  assert.match(plan(variants, records, [], new Map()).problems[0]?.message ?? "", /دیگر در سایت نیست/u);
  const copy = { ...Object.fromEntries(variants.columns.map((c) => [c.heading, formatCell(c, milk[c.path] ?? null)])),
    [VERSION_HEADING]: toVersion(7, variants.columns, milk) };

  assert.equal(plan(variants, records, [{}, copy]).problems.length, 2);
});

test("a row without a version is a new entry, unless its code is taken", () => {
  const cheese = {
    "فعال": "بله", "محصول (لینک صفحه)": "cheese", "موجودی": "3", "نام مدل": "ساده", "کد انبار": "CHEESE-1", [PRICE]: "90000",
  };

  assert.deepEqual(plan(variants, records, [{}, cheese]).rows.map(({ id, values }) => ({ id, values })), [{
    id: null,
    values: { active: true, price: 90_000, product: "cheese", sku: "CHEESE-1", stockQuantity: 3, title: "ساده" },
  }]);
  assert.match(plan(variants, records, [{}, cheese], records, ["CHEESE-1"]).problems[0]?.message ?? "", /از قبل هست/u);
  assert.equal(plan(variants, records, [{}, cheese, cheese]).problems.length, 2);
  assert.equal(plan(variants, records, [{}, { "کد انبار": "X-1" }]).rows.length, 0);
});

test("a published product keeps a category, and a new one starts as a draft", () => {
  const product: RecordValues = { brand: null, categories: ["dairy"], seoDescription: null, seoTitle: null, slug: "milk", status: "published", title: "شیر" };
  const shop = new Map([[1, product]]);

  assert.equal(plan(products, shop, [{ "دسته‌بندی‌ها (لینک صفحه)": "" }]).problems.length, 1);
  assert.equal(plan(products, shop, [{}, { "نام محصول": "پنیر", "وضعیت": "منتشرشده" }]).problems.length, 1);
  assert.equal(plan(products, shop, [{}, { "نام محصول": "پنیر", "وضعیت": "پیش‌نویس" }]).rows.length, 1);
});

test("a file of another list, and a file without the version, are refused", () => {
  const headings = [...variants.columns.map(({ heading }) => heading), VERSION_HEADING];

  assert.equal(headingProblem(headings, variants.columns), null);
  assert.equal(headingProblem(["کد انبار", VERSION_HEADING, ""], variants.columns), null);
  assert.ok(headingProblem(headings, products.columns));
  assert.ok(headingProblem(headings.slice(0, -1), variants.columns));
  assert.ok(headingProblem([...headings, PRICE], variants.columns));
});

test("the file of every spreadsheet is read, and its rows keep their numbers", () => {
  const bytes = (text: string) => new TextEncoder().encode(text);
  const expected = { headings: ["نام", "قیمت"], rows: [{ cells: ["شیر\nکم‌چرب", "1,000"], row: 2 }, { cells: ["پنیر", "2"], row: 4 }] };

  assert.deepEqual(parseSheet(bytes("\uFEFFنام,قیمت\r\n\"شیر\nکم‌چرب\",\"1,000\"\r\n,\r\nپنیر,2\r\n")), expected);
  assert.deepEqual(parseSheet(bytes("نام;قیمت\n\"شیر\nکم‌چرب\";1,000\n;\nپنیر;2")), expected);
  assert.equal(typeof parseSheet(new Uint8Array([0xc7, 0xe1, 0xff])), "string");
  assert.equal(typeof parseSheet(bytes("a,b\n\"open")), "string");
});
