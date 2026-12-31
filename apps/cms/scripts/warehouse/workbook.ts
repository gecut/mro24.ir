import { inflateRawSync } from "node:zlib";

/**
 * Reads the first sheet of an `.xlsx` file as text cells by column. The file is a ZIP of XML, and the warehouse software
 * writes plain cells only, so this needs no spreadsheet library.
 */

const END_OF_DIRECTORY = 0x06_05_4b_50;
const DIRECTORY_ENTRY = 0x02_01_4b_50;

function entriesOf(zip: Buffer): Map<string, Buffer> {
  // The end record is the last thing in the file, apart from a comment of up to 64 KB.
  let end = zip.length - 22;

  while (end >= 0 && zip.readUInt32LE(end) !== END_OF_DIRECTORY) end -= 1;
  if (end < 0) throw new Error("The file is no .xlsx workbook.");
  const entries = new Map<string, Buffer>();
  let at = zip.readUInt32LE(end + 16);

  for (let left = zip.readUInt16LE(end + 10); left > 0; left -= 1) {
    if (zip.readUInt32LE(at) !== DIRECTORY_ENTRY) throw new Error("The workbook is damaged.");
    const method = zip.readUInt16LE(at + 10);
    const size = zip.readUInt32LE(at + 20);
    const nameLength = zip.readUInt16LE(at + 28);
    const header = zip.readUInt32LE(at + 42);
    const name = zip.toString("utf8", at + 46, at + 46 + nameLength);
    const start = header + 30 + zip.readUInt16LE(header + 26) + zip.readUInt16LE(header + 28);
    const packed = zip.subarray(start, start + size);

    // Only the two parts that hold cells are worth the work.
    if (name === "xl/sharedStrings.xml" || name === "xl/worksheets/sheet1.xml") {
      entries.set(name, method === 0 ? packed : inflateRawSync(packed));
    }
    at += 46 + nameLength + zip.readUInt16LE(at + 30) + zip.readUInt16LE(at + 32);
  }

  return entries;
}

const namedEntities: Record<string, string> = { amp: "&", apos: "'", gt: ">", lt: "<", quot: "\"", };

function unescapeXml(text: string): string {
  return text.replaceAll(/&(?:#x([\da-f]+)|#(\d+)|(\w+));/giu, (whole, hex?: string, decimal?: string, name?: string) => {
    if (hex !== undefined) return String.fromCodePoint(Number.parseInt(hex, 16));
    if (decimal !== undefined) return String.fromCodePoint(Number(decimal));

    return namedEntities[name ?? ""] ?? whole;
  });
}

/** The text of a cell or of a shared string: its `<t>` parts, without the reading aid that Excel may add. */
function textOf(xml: string): string {
  const written = xml.replaceAll(/<rPh\b.*?<\/rPh>/gsu, "");

  return [...written.matchAll(/<t(?:\s[^>]*)?>(.*?)<\/t>/gsu)].map(([, text]) => unescapeXml(text ?? "")).join("");
}

function cellText(attributes: string, content: string, shared: readonly string[]): string {
  const type = /\bt="(\w+)"/u.exec(attributes)?.[1];

  if (type === "inlineStr") return textOf(content);
  const value = unescapeXml(/<v>(.*?)<\/v>/su.exec(content)?.[1] ?? "");

  return type === "s" && value !== "" ? shared[Number(value)] ?? "" : value;
}

/** Every row of the first sheet: the texts of its filled cells by the letters of their column. */
export function readSheet(file: Buffer): Map<string, string>[] {
  const entries = entriesOf(file);
  const sheet = entries.get("xl/worksheets/sheet1.xml")?.toString("utf8");

  if (sheet === undefined) throw new Error("The workbook has no first sheet.");
  const strings = entries.get("xl/sharedStrings.xml")?.toString("utf8") ?? "";
  const shared = [...strings.matchAll(/<si>(.*?)<\/si>/gsu)].map(([, xml]) => textOf(xml ?? ""));

  return [...sheet.matchAll(/<row\b[^>]*>(.*?)<\/row>/gsu)].map(([, row]) => new Map(
    [...(row ?? "").matchAll(/<c r="([A-Z]+)\d+"([^>]*?)(?:\/>|>(.*?)<\/c>)/gsu)]
      .map(([, column = "", attributes = "", content = ""]) => [column, cellText(attributes, content, shared)]),
  ));
}
