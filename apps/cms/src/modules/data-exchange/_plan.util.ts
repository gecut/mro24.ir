import type { Sheet } from "./_sheet.util";
import type { CellValue, Column, Dataset, RecordValues } from "./dataset.types";
import type { PlanChange, PlanProblem, PlanRow } from "./plan.types";

import { parseCell, readableCell } from "./_cell.util";
import { VERSION_HEADING } from "./_datasets.constants";
import { parseVersion, valueHash } from "./_version.util";

/** A row with the values that it writes, by path. */
export type WriteRow = PlanRow & { values: RecordValues };

export type ImportPlan = { problems: PlanProblem[]; rows: WriteRow[]; unchanged: number };

export type Importable = Dataset & { import: NonNullable<Dataset["import"]> };

type Stored = {
  /** The names that are taken already, out of the ones that the new rows of the file use. */
  takenKeys: ReadonlySet<string>;
  records: ReadonlyMap<number, RecordValues>;
};

/** A line of the file: its cells by heading. `version` is null for a new entry. */
export type SheetRow = {
  cells: Map<string, string>;
  key: null | string;
  row: number;
  version: null | ReturnType<typeof parseVersion> | "unreadable";
};

const same = (left: CellValue, right: CellValue) => JSON.stringify(left) === JSON.stringify(right);

/** What is wrong with the headings. Columns may move or be left out, but a file never holds a column that is not known. */
export function headingProblem(headings: string[], columns: readonly Column[]): null | string {
  const known = new Set([...columns.map(({ heading }) => heading), VERSION_HEADING]);
  const named = headings.filter(Boolean);
  const unknown = named.find((heading) => !known.has(heading));
  const twice = named.find((heading, index) => named.indexOf(heading) !== index);

  if (!named.includes(VERSION_HEADING)) {
    return `ستون «${VERSION_HEADING}» در فایل نیست. فایلی را وارد کنید که از همین فهرست خروجی گرفته‌اید.`;
  }
  if (unknown !== undefined) return `ستون «${unknown}» شناخته نشد. فایل باید خروجی همین فهرست باشد.`;

  return twice === undefined ? null : `ستون «${twice}» دو بار آمده است.`;
}

export function toSheetRows({ headings, rows }: Sheet, { columns, import: { key } }: Importable): SheetRow[] {
  const keyColumn = columns.find(({ path }) => path === key);

  return rows.map(({ cells, row }) => {
    const named = new Map(headings.map((heading, index) => [heading, cells[index] ?? ""]));
    const version = named.get(VERSION_HEADING)?.trim() ?? "";
    const parsed = keyColumn && parseCell(keyColumn, named.get(keyColumn.heading) ?? "");

    return {
      cells: named,
      key: parsed && "value" in parsed && typeof parsed.value === "string" ? parsed.value : null,
      row,
      version: version === "" ? null : parseVersion(version, columns) ?? "unreadable",
    };
  });
}

/** The change of one cell of an entry that exists: a value to write, a sentence, or null for none. */
function changeOf(column: Column, cell: string, exported: string, current: CellValue): null | string | { value: CellValue } {
  const parsed = parseCell(column, cell);

  // An entry may hold what a file may not, such as an empty name of old data. Untouched, it is no reason to stop.
  if ("problem" in parsed) return cell.trim() === "" && valueHash(column, null) === exported ? null : parsed.problem;
  const { value } = parsed;

  if (valueHash(column, value) === exported || same(value, current)) return null;
  if (column.use !== undefined) return "این ستون از فایل تغییر نمی‌کند. مقدار قبلی را برگردانید یا آن را در پنل تغییر دهید.";
  if (valueHash(column, current) !== exported) {
    return `بعد از خروجی گرفتن، این مقدار در سایت عوض شده و حالا «${readableCell(column, current)}» است. دوباره خروجی بگیرید.`;
  }

  return { value };
}

type RowResult = { problems: PlanProblem[]; values: RecordValues };

function readUpdate(sheet: SheetRow, hashes: Map<string, string>, current: RecordValues, columns: readonly Column[]): RowResult {
  const result: RowResult = { problems: [], values: {} };

  for (const column of columns) {
    const cell = sheet.cells.get(column.heading);

    if (cell === undefined) continue;
    const change = changeOf(column, cell, hashes.get(column.path) ?? "", current[column.path] ?? null);

    if (typeof change === "string") result.problems.push({ column: column.heading, message: change, row: sheet.row });
    else if (change) result.values[column.path] = change.value;
  }

  return result;
}

function readNew(sheet: SheetRow, columns: readonly Column[]): RowResult {
  const result: RowResult = { problems: [], values: {} };

  for (const column of columns.filter(({ use }) => use !== "shown")) {
    const parsed = parseCell(column, sheet.cells.get(column.heading) ?? "");

    if ("problem" in parsed) result.problems.push({ column: column.heading, message: parsed.problem, row: sheet.row });
    else if (parsed.value !== null) result.values[column.path] = parsed.value;
  }

  return result;
}

const nameOf = ({ key, version }: SheetRow): null | string => {
  if (version === null) return key === null ? null : `new ${key}`;

  return version === "unreadable" ? null : `id ${version.id}`;
};

/** The entries that more than one row of the file names. */
function repeatedNames(rows: SheetRow[]): Set<string> {
  const met = new Set<string>();

  return new Set(rows.map(nameOf).filter((name): name is string => {
    if (name === null) return false;
    const isRepeated = met.has(name);

    met.add(name);

    return isRepeated;
  }));
}

/** Why a row cannot be read at all: its version, or an entry that stands in the file or in the shop already. */
function rowProblem(sheet: SheetRow, repeated: ReadonlySet<string>, { records, takenKeys }: Stored): null | string {
  const { key, version } = sheet;
  const isRepeated = repeated.has(nameOf(sheet) ?? "");

  if (version === "unreadable") return `ستون «${VERSION_HEADING}» خراب شده است. برای ردیف تازه آن را خالی بگذارید، وگرنه دوباره خروجی بگیرید.`;
  if (version === null) {
    if (key !== null && takenKeys.has(key)) {
      return `«${key}» از قبل هست. برای تغییر آن، ستون «${VERSION_HEADING}» همان ردیف را نگه دارید.`;
    }

    return isRepeated ? `«${key}» در فایل تکراری است.` : null;
  }
  if (!records.has(version.id)) return "این مورد دیگر در سایت نیست. ردیف آن را پاک کنید.";

  return isRepeated
    ? `این ردیف تکراری است. اگر مورد تازه‌ای است، ستون «${VERSION_HEADING}» آن را خالی کنید.`
    : null;
}

function toChanges(values: RecordValues, current: RecordValues, columns: readonly Column[]): PlanChange[] {
  return columns.filter(({ path }) => Object.hasOwn(values, path)).map((column) => ({
    column: column.heading,
    from: readableCell(column, current[column.path] ?? null),
    to: readableCell(column, values[column.path] ?? null),
  }));
}

/**
 * What the file changes, and everything in it that is wrong. Only a cell that a person changed counts: an entry that is
 * not in the file, and a value that moved in the shop since the export, such as the stock, stay as they are.
 */
export function planImport(rows: SheetRow[], dataset: Importable, stored: Stored): ImportPlan {
  const { columns, import: { check, key } } = dataset;
  const plan: ImportPlan = { problems: [], rows: [], unchanged: 0 };
  const repeated = repeatedNames(rows);

  for (const sheet of rows) {
    const refusal = rowProblem(sheet, repeated, stored);

    if (refusal !== null) {
      plan.problems.push({ message: refusal, row: sheet.row });
      continue;
    }
    const version = sheet.version as null | { hashes: Map<string, string>; id: number };
    const current = version ? stored.records.get(version.id) ?? {} : {};
    const { problems, values } = version ? readUpdate(sheet, version.hashes, current, columns) : readNew(sheet, columns);
    const isChanged = version === null || Object.keys(values).length > 0;
    const wrong = isChanged && problems.length === 0 ? check?.({ categories: null, ...current, ...values }, version === null) : null;

    plan.problems.push(...problems, ...(wrong ? [{ message: wrong, row: sheet.row }] : []));
    if (problems.length > 0) continue;
    if (!isChanged) plan.unchanged += 1;
    else {
      plan.rows.push({
        changes: toChanges(values, current, columns),
        id: version?.id ?? null,
        // A model alone says little: «مشکی» stands under many products.
        name: [current["product.title"], values.title ?? current.title ?? values[key] ?? current[key]].filter(Boolean).join("، "),
        row: sheet.row,
        values,
      });
    }
  }

  return plan;
}
