import { parse } from "csv-parse/sync";

/** The lines of a file, each with the number that a spreadsheet shows for it. */
export type Sheet = { headings: string[]; rows: { cells: string[]; row: number }[] };

const DELIMITERS = [",", ";", "\t"] as const;

/** Spreadsheets write the separator of the country that they are set to. */
function delimiterOf(heading: string): string {
  const count = (delimiter: string) => heading.split(delimiter).length;

  return [...DELIMITERS].sort((left, right) => count(right) - count(left))[0] ?? ",";
}

/** Reads the bytes of a CSV file; the text is the reason why it is none. */
export function parseSheet(data: Uint8Array): Sheet | string {
  let text: string;

  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(data);
  } catch {
    return "حروف فارسی این فایل خوانده نمی‌شود. در اکسل آن را با نوع «CSV UTF-8» ذخیره کنید.";
  }

  try {
    const lines = parse(text, {
      delimiter: delimiterOf(text.split("\n", 1)[0] ?? ""),
      relax_column_count: true,
      skip_empty_lines: false,
    }) as string[][];
    const [headings = [], ...rest] = lines;

    return {
      headings: headings.map((heading) => heading.trim()),
      rows: rest.map((cells, index) => ({ cells, row: index + 2 })).filter(({ cells }) => cells.some((cell) => cell.trim())),
    };
  } catch {
    return "این فایل CSV سالم نیست. دوباره خروجی بگیرید و همان فایل را تغییر دهید.";
  }
}
