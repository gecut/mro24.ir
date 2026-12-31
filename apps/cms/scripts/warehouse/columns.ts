import { normalizePersianText } from "@nexload-sdk/persian/text";

/**
 * The columns that the shop reads. The file holds purchase prices too: a column that is not named here is never read, so
 * it can reach neither the database nor a report.
 */
const columns = {
  barcodes: "بارکد",
  group: "گروه",
  name: "نام",
  price: "قیمت فروش",
  sku: "کد",
  stock: "موجودی",
  unit: "واحد اصلی",
} as const;

export type WarehouseRow = Record<keyof typeof columns, string> & { line: number };

export function readWarehouseRows([header, ...rows]: Map<string, string>[]): WarehouseRow[] {
  const letters = Object.entries(columns).map(([key, title]) => {
    const found = [...header ?? []].filter(([, text]) => normalizePersianText(text) === title);

    if (found.length !== 1) throw new Error(`The first row must name the column «${title}» once; it does so ${found.length} times.`);

    return [key, found[0]?.[0] ?? ""] as const;
  });

  return rows
    .map((row, index) => ({
      ...Object.fromEntries(letters.map(([key, letter]) => [key, row.get(letter) ?? ""])) as Record<keyof typeof columns, string>,
      line: index + 2,
    }))
    // Excel keeps rows that were emptied.
    .filter(({ name, sku }) => name.trim() !== "" || sku.trim() !== "");
}
