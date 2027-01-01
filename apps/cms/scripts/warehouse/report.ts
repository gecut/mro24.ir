import { formatNumber } from "@nexload-sdk/persian/digits";

import type { WarehouseRow } from "./columns";
import type { ImportPlan } from "./plan";
import type { WarehouseProduct } from "./product";

import { proposeBrands } from "./brand-proposals";
import { categoryOfGroup, restrictedGroups } from "./categories";
import { minimumPriceRial } from "./product";

/** The counts of a file. They are the same before and after the import, so two runs can be compared. */
export type ImportCounts = {
  badBarcodes: number
  groups: number
  lowPrices: number
  negativeStock: number
  positiveStock: number
  repeatedNames: number
  restricted: number
  rows: number
  unreadable: number
  weighed: number
  zeroStock: number
};

function repeatedTitles(products: readonly WarehouseProduct[]): Map<string, string[]> {
  const codes = Map.groupBy(products, ({ title }) => title);

  return new Map([...codes].filter(([, list]) => list.length > 1).map(([title, list]) => [title, list.map(({ sku }) => sku)]));
}

const isRestricted = ({ source }: WarehouseProduct) => restrictedGroups.includes(source.group);

export function countRows(rows: readonly WarehouseRow[], products: readonly WarehouseProduct[]): ImportCounts {
  const count = (test: (product: WarehouseProduct) => boolean) => products.filter(test).length;

  return {
    badBarcodes: count(({ hasBadBarcode }) => hasBadBarcode),
    groups: new Set(products.map(({ source }) => source.group)).size,
    lowPrices: count(({ price }) => price === null),
    negativeStock: count(({ stockInFile }) => stockInFile < 0),
    positiveStock: count(({ stockInFile }) => stockInFile > 0),
    repeatedNames: repeatedTitles(products).size,
    restricted: count(isRestricted),
    rows: rows.length,
    unreadable: rows.length - products.length,
    weighed: count(({ isWeighed }) => isWeighed),
    zeroStock: count(({ stockInFile }) => stockInFile === 0),
  };
}

export type ReportInput = {
  counts: ImportCounts
  isWritten: boolean
  plan: ImportPlan
  products: readonly WarehouseProduct[]
  /** The lines of the file that could not be read. */
  unreadableLines: readonly number[]
};

const section = (title: string, lines: readonly string[]) => (lines.length === 0 ? [] : [`## ${title} (${formatNumber(lines.length)})`, "", ...lines.map((line) => `- ${line}`), ""]);

/** The report for the owner, as Markdown. It holds the goods and selling prices of the shop: it never goes into Git. */
export function importReport({ counts, isWritten, plan, products, unreadableLines }: ReportInput): string {
  const named = ({ sku, title }: WarehouseProduct) => `${sku}: ${title}`;
  const groups = Map.groupBy(products, ({ source }) => source.group);
  const facts = [
    ["ردیف‌ها", counts.rows],
    ["ردیف ناخوانا", counts.unreadable],
    ["گروه انبار", counts.groups],
    ["موجودی مثبت", counts.positiveStock],
    ["موجودی منفی (صفر ثبت می‌شود)", counts.negativeStock],
    ["موجودی صفر", counts.zeroStock],
    [`قیمت کمتر از ${formatNumber(minimumPriceRial)} ریال`, counts.lowPrices],
    ["کالای کیلویی", counts.weighed],
    ["کالای گروه دخانیات", counts.restricted],
    ["بارکد نادرست", counts.badBarcodes],
    ["نام تکراری", counts.repeatedNames],
    ["محصول تازه", plan.creates.length],
    ["محصول با تغییر", plan.updates.length],
    ["محصول بی‌تغییر", plan.unchanged.length],
  ] as const;

  return [
    "# گزارش ورود کالا از انبار",
    "",
    isWritten ? "این اجرا داده‌ها را ذخیره کرد." : "اجرای آزمایشی: چیزی ذخیره نشد.",
    "",
    "| موضوع | تعداد |",
    "| --- | --- |",
    ...facts.map(([label, count]) => `| ${label} | ${formatNumber(count)} |`),
    "",
    "## گروه‌های انبار",
    "",
    "| گروه | دسته سایت | تعداد |",
    "| --- | --- | --- |",
    ...[...groups].toSorted(([, first], [, second]) => second.length - first.length)
      .map(([group, list]) => `| ${group} | ${list[0]?.category ?? (categoryOfGroup(group) === undefined ? "گروه ناشناخته" : "بدون دسته")} | ${formatNumber(list.length)} |`),
    "",
    ...section("ردیف‌های ناخوانا", unreadableLines.map((line) => `سطر ${formatNumber(line)}`)),
    ...section("قیمت نامعتبر: پیش‌نویس و خاموش می‌ماند", products.filter(({ price }) => price === null).map(named)),
    ...section("بارکد نادرست: هیچ بارکدی ثبت نمی‌شود", products.filter(({ hasBadBarcode }) => hasBadBarcode).map(named)),
    ...section("نام تکراری: هر کدام لینک جدا دارد", [...repeatedTitles(products)].map(([title, codes]) => `${title}: ${codes.join("، ")}`)),
    ...section("قیمت تازه از قیمت حراج بیشتر نیست: قیمت عوض نمی‌شود", plan.saleConflicts.map(({ price, stored }) => `${stored.sku}: ${formatNumber(price)} تومان`)),
    ...section("در فایل نیست: بدون تغییر می‌ماند", plan.missing.map(({ sku, source }) => `${sku}: ${source?.name ?? ""}`)),
    ...section("برندهای پیشنهادی: چیزی ساخته نمی‌شود", proposeBrands(products.map(({ source }) => source.name)).map(({ count, name }) => `${name}: ${formatNumber(count)} کالا`)),
  ].join("\n");
}
