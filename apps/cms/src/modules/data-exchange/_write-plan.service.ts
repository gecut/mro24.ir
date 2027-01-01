import type { PayloadRequest } from "payload";

import { sql } from "@payloadcms/db-postgres";
import { APIError, ValidationError } from "payload";

import { postgresTransaction } from "@/shared/lib";

import type { Analysis, LinkIds } from "./_analyse.service";
import type { WriteRow } from "./_plan.util";
import type { ExchangeCollection } from "./dataset.types";

import { linkName } from "./_analyse.service";
import { datasets } from "./_datasets.constants";
import { writeProductCategories } from "./_product-categories.service";

/** Holds the entries until the transaction ends, in the id order of every other writer, so nobody waits in a circle. */
export async function lockRecords(req: PayloadRequest, collection: ExchangeCollection, ids: number[]): Promise<void> {
  if (ids.length === 0) return;
  await postgresTransaction(req).execute(sql`
    SELECT id FROM ${sql.identifier(collection.replaceAll("-", "_"))}
    WHERE id IN (${sql.join(ids.map((id) => sql`${id}`), sql`, `)})
    ORDER BY id
    FOR NO KEY UPDATE
  `);
}

/** The fields of a row as Payload takes them, and the categories of a product, which stand in a collection of their own. */
function toData(collection: ExchangeCollection, { id, values }: WriteRow, links: LinkIds) {
  const data: Record<string, unknown> = {};
  let categories: number[] | undefined;

  for (const column of datasets[collection].columns) {
    if (!Object.hasOwn(values, column.path)) continue;
    const value = values[column.path];

    if (column.kind === "links") {
      categories = [value ?? []].flat().flatMap((slug) => links.get(linkName(column.to, String(slug))) ?? []);
    } else {
      data[column.path] = column.kind === "link" && value !== null
        ? links.get(linkName(column.to, String(value)))
        : value;
    }
  }
  // Payload builds the link from the name unless it is told that somebody wrote one.
  if (id === null && typeof data.slug === "string") data.slugLock = false;

  return { categories, data };
}

async function writeRow(req: PayloadRequest, collection: ExchangeCollection, row: WriteRow, links: LinkIds): Promise<void> {
  const { categories, data } = toData(collection, row, links);
  const shared = { collection, depth: 0, overrideAccess: false, req } as const;

  if (row.id === null) {
    const { id } = await req.payload.create({ ...shared, data: data as never });

    if (categories) await writeProductCategories(req, id, categories);

    return;
  }
  // Before the product itself: it may be published by the same row, and that asks for a category.
  if (categories) await writeProductCategories(req, row.id, categories);
  if (Object.keys(data).length > 0) await req.payload.update({ ...shared, data: data as never, id: row.id });
}

/** The sentence of a refusal by a rule of the shop; null for a fault, which is not for staff to read. */
function refusalText(error: unknown): null | string {
  if (error instanceof ValidationError) return error.data.errors.map(({ message }) => message).join(" ");

  return error instanceof APIError && error.status < 500 ? error.message : null;
}

/** Writes every row or none: the first refusal ends the transaction of the request. */
export async function writePlan(req: PayloadRequest, collection: ExchangeCollection, { links, plan }: Analysis): Promise<void> {
  for (const row of plan.rows) {
    try {
      await writeRow(req, collection, row, links);
    } catch (error) {
      const text = refusalText(error);

      if (text === null) throw error;
      throw new APIError(`هیچ تغییری ثبت نشد. ردیف ${row.row} («${row.name}»): ${text}`, 400);
    }
  }
}
