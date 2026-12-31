import type { Payload } from "payload";

import type { ImportOptions } from "./options";

import { readWarehouseRows } from "./columns";
import { planImport } from "./plan";
import { toWarehouseProduct } from "./product";
import { countRows, type ImportCounts, importReport } from "./report";
import { loadStoredProducts } from "./stored-products";
import { readSheet } from "./workbook";
import { type ImportResult, writeImport } from "./write";

/** Reads the file, compares it with the shop, writes when asked to, and tells what it found. */
export async function runImport(
  payload: Payload,
  file: Buffer,
  { exportedAt, publish, write }: Pick<ImportOptions, "exportedAt" | "publish" | "write">,
  now = new Date(),
): Promise<{ counts: ImportCounts; report: string; result: ImportResult | null }> {
  const rows = readWarehouseRows(readSheet(file));
  const read = rows.map((row) => ({ line: row.line, product: toWarehouseProduct(row), }));
  const products = read.flatMap(({ product }) => (product === null ? [] : [product]));
  const repeated = [...Map.groupBy(products, ({ sku }) => sku)].find(([, list]) => list.length > 1);

  if (repeated) throw new Error(`The code ${repeated[0]} stands in the file ${repeated[1].length} times, so nothing was written.`);
  const stored = await loadStoredProducts(payload);
  const plan = planImport(products, stored.products, stored.slugs);
  const result = write ? await writeImport(payload, { exportedAt, now, plan, products, publish, }) : null;
  const counts = countRows(rows, products);

  return {
    counts,
    report: importReport({
      counts,
      isWritten: write,
      plan,
      products,
      unreadableLines: read.filter(({ product }) => product === null).map(({ line }) => line),
    }),
    result,
  };
}
