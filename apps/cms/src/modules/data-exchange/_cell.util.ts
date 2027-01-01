import { isBarcode, normalizeBarcode } from "@repo/schema/semantic-fields";
import { match } from "ts-pattern";

import { formatJalaliPattern, fromJalali, isValidJalaliDate, TEHRAN_TIME_ZONE } from "@nexload-sdk/persian/date";
import { toEnglishDigits } from "@nexload-sdk/persian/digits";

import type { CellValue, Column } from "./dataset.types";

type ParsedCell = { problem: string } | { value: CellValue };

const YES = "بله";
const NO = "خیر";
const LIST_SEPARATOR = "، ";

// What a spreadsheet would run as a formula, or turn into a number or a date and then save in its own form.
const readsAsFormula = /^(?:'|\s*[=+\-@＝＋－＠]|[\t\r\n])/u;
const readsAsNumber = /^(?:[\d.,:/\s-]+|\d+e\d+|[a-z]{3,9}[-\s]?\d{1,4}|true|false)$/iu;
const wasNumber = /^\d(?:\.\d+)?e\+\d+$/iu;

const listOf = (text: string) => text.split(/[،,]/u).map((part) => part.trim())
  .filter(Boolean);

/** A `'` in front keeps a code, a barcode or a formula as text in every spreadsheet; `parseCell` takes it off. */
function marked(text: string): string {
  return readsAsFormula.test(text) || readsAsNumber.test(text) ? `'${text}` : text;
}

function parseTime(text: string): ParsedCell {
  const [, year, month, day, hour = 0, minute = 0] = (
    /^(\d{4})[/-](\d{1,2})[/-](\d{1,2})(?:\s+(\d{1,2}):(\d{2}))?$/u.exec(text)?.map(Number).map((part) => (
      Number.isNaN(part) ? undefined : part
    )) ?? []
  );

  if (
    year === undefined || month === undefined || day === undefined
    || year < 1300 || !isValidJalaliDate(year, month, day) || hour > 23 || minute > 59
  ) {
    return { problem: "تاریخ و ساعت را به این شکل بنویسید: ۱۴۰۵/۱۰/۰۷ ۱۰:۰۰" };
  }

  return { value: fromJalali({ day, hour, minute, month, year }, { timeZone: TEHRAN_TIME_ZONE }).toISOString() };
}

function parseNumber(text: string, minimum: number | undefined): ParsedCell {
  const digits = text.replace(/[٬,\s]/gu, "");
  const value = Number(digits);

  if (!/^-?\d+$/u.test(digits) || !Number.isSafeInteger(value)) {
    return { problem: "این خانه باید یک عدد کامل باشد." };
  }

  return minimum !== undefined && value < minimum ? { problem: "عدد نمی‌تواند منفی باشد." } : { value };
}

function parseBarcodes(text: string): ParsedCell {
  const barcodes = [...new Set(listOf(text).map(normalizeBarcode))];

  return barcodes.every(isBarcode) ? { value: barcodes } : { problem: "هر بارکد باید ۸ تا ۱۶ رقم باشد." };
}

/** What a person reads in the cell, without the mark that a spreadsheet needs. */
export function readableCell(column: Column, value: CellValue): string {
  if (value === null) return "";

  return match(column)
    .with({ kind: "choice" }, ({ options }) => options[String(value)] ?? String(value))
    .with({ kind: "switch" }, () => (value === true ? YES : NO))
    // With Persian digits no spreadsheet takes the text for a date of its own calendar.
    .with({ kind: "time" }, () => (
      formatJalaliPattern(String(value), "yyyy/MM/dd HH:mm", { digits: "persian", timeZone: TEHRAN_TIME_ZONE }) ?? ""
    ))
    .with({ kind: "barcodes" }, { kind: "links" }, () => (Array.isArray(value) ? value.join(LIST_SEPARATOR) : ""))
    .with({ kind: "link" }, { kind: "number" }, { kind: "text" }, () => String(value))
    .exhaustive();
}

/** The cell as it stands in the file. */
export function formatCell(column: Column, value: CellValue): string {
  const text = readableCell(column, value);

  return match(column.kind)
    .with("barcodes", "link", "links", "text", () => marked(text))
    .with("choice", "number", "switch", "time", () => text)
    .exhaustive();
}

/** The value of a cell, or the sentence that tells what to correct. An empty cell is null. */
export function parseCell(column: Column, cell: string): ParsedCell {
  const text = (cell.startsWith("'") ? cell.slice(1) : cell).replace(/\r\n?/gu, "\n").trim();

  if (text === "") return column.required ? { problem: "این خانه نباید خالی باشد." } : { value: null };
  if (column.kind !== "number" && wasNumber.test(text)) {
    return { problem: "نرم‌افزار جدول این عدد را کوتاه کرده است. عدد کامل را با یک ' در ابتدای آن بنویسید." };
  }

  return match(column)
    .returnType<ParsedCell>()
    .with({ kind: "text" }, ({ maxLength }) => (
      maxLength !== undefined && text.length > maxLength
        ? { problem: `این متن باید حداکثر ${maxLength} حرف باشد.` }
        : { value: text }
    ))
    .with({ kind: "link" }, () => ({ value: text }))
    .with({ kind: "links" }, () => ({ value: [...new Set(listOf(text))].sort() }))
    .with({ kind: "barcodes" }, () => parseBarcodes(text))
    .with({ kind: "number" }, ({ minimum }) => parseNumber(toEnglishDigits(text), minimum))
    .with({ kind: "time" }, () => parseTime(toEnglishDigits(text)))
    .with({ kind: "switch" }, () => (
      text === YES || text === NO ? { value: text === YES } : { problem: `این خانه باید «${YES}» یا «${NO}» باشد.` }
    ))
    .with({ kind: "choice" }, ({ options }) => {
      const value = Object.keys(options).find((option) => options[option] === text);

      return value === undefined
        ? { problem: `یکی از این‌ها را بنویسید: ${Object.values(options).join(LIST_SEPARATOR)}` }
        : { value };
    })
    .exhaustive();
}

/** The stored value as the file can hold it: what the file cannot say, such as seconds, never counts as a change. */
export function storedValue(column: Column, raw: unknown): CellValue {
  const value = match(column.kind)
    .returnType<unknown>()
    .with("link", () => (raw as null | undefined | { slug?: null | string })?.slug ?? null)
    .with("links", () => (Array.isArray(raw) ? raw.sort() : []))
    .with("barcodes", "choice", "number", "switch", "text", "time", () => raw ?? null)
    .exhaustive() as CellValue;
  const parsed = parseCell(column, formatCell(column, value));

  return "value" in parsed ? parsed.value : value;
}
