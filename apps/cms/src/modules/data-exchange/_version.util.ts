import { createHash } from "node:crypto";

import type { CellValue, Column, RecordValues } from "./dataset.types";

const HASH_LENGTH = 6;

/** A short mark of one exported value. It finds a change; it protects nothing. */
export function valueHash(column: Column, value: CellValue): string {
  return createHash("sha256").update(JSON.stringify([column.path, value]))
    .digest("hex")
    .slice(0, HASH_LENGTH);
}

/** The last cell of a row: the id of the entry and, for each column, what the file said on the day of the export. */
export function toVersion(id: number, columns: readonly Column[], values: RecordValues): string {
  return `${id}-${columns.map((column) => valueHash(column, values[column.path] ?? null)).join("")}`;
}

/** Null for a text that is no version of these columns. */
export function parseVersion(text: string, columns: readonly Column[]): null | { hashes: Map<string, string>; id: number } {
  const [, id, hashes] = /^(\d+)-([0-9a-f]+)$/u.exec(text) ?? [];

  if (id === undefined || hashes?.length !== columns.length * HASH_LENGTH) return null;

  return {
    hashes: new Map(columns.map(({ path }, index) => [path, hashes.slice(index * HASH_LENGTH, (index + 1) * HASH_LENGTH)])),
    id: Number(id),
  };
}
