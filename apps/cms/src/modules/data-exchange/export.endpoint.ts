import type { Endpoint, PayloadHandler, Where } from "payload";

import * as z from "zod";

import { writeCmsEvent } from "@/shared/lib";

import { exportableFor } from "./exchange.access";

const requestSchema = z.object({ collection: z.string(), where: z.record(z.string(), z.unknown()).default({}) });

const refusal = (message: string, status: number) => Response.json({ errors: [{ message }] }, { status });

/**
 * `POST /api/exports/download`, the download of the plugin behind the rules of the shop: only who and which entries
 * come from the request. The plugin reads them as this person, so a filter cannot reach what the person may not read.
 */
export function guardedDownload(download: PayloadHandler): Omit<Endpoint, "root"> {
  return {
    handler: async (req) => {
      const input = requestSchema.safeParse(await req.json?.().catch(() => null));
      const collection = exportableFor(req.user, input.data?.collection);

      if (!input.success || !collection) return refusal("شما به خروجی این فهرست دسترسی ندارید.", 403);
      const where = input.data.where as Where;
      const { totalDocs } = await req.payload.count({ collection, overrideAccess: false, req, where });

      if (totalDocs === 0) return refusal("در این فهرست چیزی برای خروجی نیست.", 400);
      writeCmsEvent("info", {
        completed: totalDocs,
        event: "cms.data.exported",
        scope: collection,
        staffId: String(req.user?.id),
      }, "Data file exported");

      return download(Object.assign(req, {
        json: () => Promise.resolve({ data: { collectionSlug: collection, fields: ["id"], format: "csv", sort: "id", where } }),
      }));
    },
    method: "post",
    path: "/download",
  };
}
