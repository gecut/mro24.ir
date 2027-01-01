import { crc32, deflateRawSync } from "node:zlib";

/** Test-only: an `.xlsx` file in memory, with shared strings as the warehouse software writes them. */
export function workbookOf(rows: readonly (readonly string[])[]): Buffer {
  const shared = [...new Set(rows.flat())];
  const escape = (text: string) => text.replaceAll("&", "&amp;").replaceAll("<", "&lt;");
  const letter = (index: number) => String.fromCodePoint(65 + index);
  const cells = (row: readonly string[], number: number) => row
    .map((text, index) => (text === "" ? `<c r="${letter(index)}${number}" s="1"/>` : `<c r="${letter(index)}${number}" t="s"><v>${shared.indexOf(text)}</v></c>`))
    .join("");

  return zipOf({
    "[Content_Types].xml": "<Types/>",
    "xl/sharedStrings.xml": `<sst>${shared.map((text) => `<si><t xml:space="preserve">${escape(text)}</t></si>`).join("")}</sst>`,
    "xl/worksheets/sheet1.xml": `<worksheet><sheetData>${rows.map((row, index) => `<row r="${index + 1}">${cells(row, index + 1)}</row>`).join("")}</sheetData></worksheet>`,
  });
}

function zipOf(files: Record<string, string>): Buffer {
  const parts: Buffer[] = [];
  const directory: Buffer[] = [];
  let offset = 0;

  for (const [name, text] of Object.entries(files)) {
    const title = Buffer.from(name);
    const content = Buffer.from(text);
    const packed = deflateRawSync(content);
    const sizes = Buffer.alloc(16);

    sizes.writeUInt32LE(crc32(content), 0);
    sizes.writeUInt32LE(packed.length, 4);
    sizes.writeUInt32LE(content.length, 8);
    sizes.writeUInt16LE(title.length, 12);
    const local = Buffer.from([0x50, 0x4b, 3, 4, 20, 0, 0, 0, 8, 0, 0, 0, 0, 0]);
    const central = Buffer.from([0x50, 0x4b, 1, 2, 20, 0, 20, 0, 0, 0, 8, 0, 0, 0, 0, 0]);
    const tail = Buffer.alloc(14);

    tail.writeUInt32LE(offset, 10);
    parts.push(local, sizes, title, packed);
    directory.push(central, sizes, tail, title);
    offset += local.length + sizes.length + title.length + packed.length;
  }
  const end = Buffer.alloc(22);
  const list = Buffer.concat(directory);

  end.writeUInt32LE(0x06_05_4b_50, 0);
  end.writeUInt16LE(Object.keys(files).length, 8);
  end.writeUInt16LE(Object.keys(files).length, 10);
  end.writeUInt32LE(list.length, 12);
  end.writeUInt32LE(offset, 16);

  return Buffer.concat([...parts, list, end]);
}

/** The columns of a test file. The last one is private, as in the real file: nothing may read it. */
const header = ["کد", "گروه", "نام", "واحد اصلی", "موجودی", "بارکد", "قیمت فروش", "قیمت خرید"];

export type FixtureRow = { barcode?: string; group?: string; name?: string; price?: string; sku: string; stock?: string; unit?: string };

export const PRIVATE_PRICE = "777123";

/** A file of the warehouse with one row for each product. */
export const warehouseFile = (rows: readonly FixtureRow[]): Buffer => workbookOf([
  header,
  ...rows.map(({ barcode = "", group = "لبنیات", name = "کاله شیر ۱ لیتری", price = "500000", sku, stock = "0", unit = "عدد" }) => (
    [sku, group, name, unit, stock, barcode, price, PRIVATE_PRICE]
  )),
]);
