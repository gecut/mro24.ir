import { isBarcode, normalizeBarcode } from "@repo/schema/semantic-fields";

import { toEnglishDigits } from "@nexload-sdk/persian/digits";
import { normalizePersianText, slugify } from "@nexload-sdk/persian/text";

import type { WarehouseRow } from "./columns";

import { categoryOfGroup } from "./categories";
import { netContentOf } from "./net-content";

/** A row of the warehouse as the shop stores it. */
export type WarehouseProduct = {
  barcodes: string[]
  category: null | string
  /** At least one fragment is no barcode, so none of the row is taken: a wrong one would find another product. */
  hasBadBarcode: boolean
  isWeighed: boolean
  line: number
  /** In Toman; null when the price of the file cannot be the price of anything. */
  price: null | number
  slug: string
  sku: string
  source: { group: string; name: string; unit: string }
  /** What the file says; it is below zero when the warehouse sold more than it had entered. */
  stockInFile: number
  title: string
  variantTitle: string
};

const RIAL_PER_TOMAN = 10;
/** A lower price is a gap in the file, not a price. */
export const minimumPriceRial = 1_000;

/** A whole number of the file, or null when the cell holds something else. */
function wholeNumber(text: string): null | number {
  const plain = toEnglishDigits(text).replaceAll(/[\s,٬]/gu, "");

  return /^-?\d+(?:\.0+)?$/u.test(plain) ? Number.parseInt(plain, 10) : null;
}

function barcodesOf(text: string): string[] {
  const list = normalizeBarcode(text).replace(/-+$/u, "");

  return list === "" ? [] : [...new Set(list.split("-"))];
}

/** The link of a product. The point of «1.5» becomes a dash, or the link would say 15. */
function slugOf(title: string): string {
  return slugify(toEnglishDigits(title).replaceAll(/(?<=\d)[./](?=\d)/gu, "-").replaceAll(/[*+]/gu, " "));
}

/** The product of a row, or null when its code, name or stock cannot be read. */
export function toWarehouseProduct(row: WarehouseRow): null | WarehouseProduct {
  const sku = toEnglishDigits(row.sku).trim();
  const title = normalizePersianText(row.name, { digits: "persian", });
  const stockInFile = wholeNumber(row.stock);

  if (sku === "" || title === "" || stockInFile === null) return null;
  const group = normalizePersianText(row.group);
  const unit = normalizePersianText(row.unit);
  const priceRial = wholeNumber(row.price) ?? 0;
  const barcodes = barcodesOf(row.barcodes);
  const hasBadBarcode = barcodes.some((barcode) => !isBarcode(barcode));

  return {
    barcodes: hasBadBarcode ? [] : barcodes,
    category: categoryOfGroup(group) ?? null,
    hasBadBarcode,
    isWeighed: unit === "کیلو",
    line: row.line,
    price: priceRial < minimumPriceRial ? null : Math.round(priceRial / RIAL_PER_TOMAN),
    sku,
    slug: slugOf(title) || `product-${sku}`,
    // As it was written: staff compare it with the warehouse.
    source: { group: row.group.trim(), name: row.name.trim(), unit: row.unit.trim(), },
    stockInFile,
    title,
    variantTitle: netContentOf(title) ?? "عددی",
  };
}
