import type { PayloadRequest } from "payload";

import type { ExchangeCollection } from "./dataset.types";

import { formatCell } from "./_cell.util";
import { datasets, VERSION_HEADING } from "./_datasets.constants";
import { readRecords } from "./_read-records.service";
import { toVersion } from "./_version.util";

/** The lines of the file for these entries, by heading. Only a file that may come back carries the version. */
export async function exportRows(
  req: PayloadRequest,
  collection: ExchangeCollection,
  ids: number[],
): Promise<Record<string, string>[]> {
  const { columns, import: canImport } = datasets[collection];
  const records = await readRecords(req, collection, ids);

  return ids.flatMap((id) => {
    const values = records.get(id);

    return values ? [{
      ...Object.fromEntries(columns.map((column) => [column.heading, formatCell(column, values[column.path] ?? null)])),
      ...(canImport ? { [VERSION_HEADING]: toVersion(id, columns, values) } : {}),
    }] : [];
  });
}
