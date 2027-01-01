import type { PayloadRequest } from "payload";

import type { ExchangeCollection, RecordValues } from "./dataset.types";

import { storedValue } from "./_cell.util";
import { datasets } from "./_datasets.constants";

const CHUNK = 500;

const at = (source: unknown, path: string): unknown => path.split(".").reduce<unknown>(
  (value, key) => (value !== null && typeof value === "object" ? (value as Record<string, unknown>)[key] : undefined),
  source,
);

/**
 * The entries as their file shows them, by id, read as the person who asked. An id that is gone is left out. Both ways
 * read through here, so a value that nobody touched always reads back the same.
 */
export async function readRecords(
  req: PayloadRequest,
  collection: ExchangeCollection,
  ids: number[],
): Promise<Map<number, RecordValues>> {
  const { columns, related } = datasets[collection];
  const records = new Map<number, RecordValues>();

  for (let start = 0; start < ids.length; start += CHUNK) {
    const chunk = ids.slice(start, start + CHUNK);
    const { docs } = await req.payload.find({
      collection,
      depth: 1,
      overrideAccess: false,
      pagination: false,
      req,
      select: Object.fromEntries(
        columns.filter(({ path }) => path !== related?.path).map(({ path }) => [path.split(".")[0], true]),
      ),
      where: { id: { in: chunk, }, },
    });
    const more = await related?.read(req, chunk);

    for (const doc of docs) {
      const source = related ? { ...doc, [related.path]: more?.get(doc.id), } : doc;

      records.set(doc.id, Object.fromEntries(columns.map((column) => [column.path, storedValue(column, at(source, column.path))])));
    }
  }

  return records;
}
