import type { Endpoint } from "payload";

import type { PlanPreview } from "./plan.types";

import { analyseFile, MAXIMUM_FILE_BYTES } from "./_analyse.service";
import { importableFor } from "./exchange.access";

const refusal = (message: string, status: number) => Response.json({ errors: [{ message }] }, { status });

/** `POST /api/imports/check?collection=products` with the bytes of the file: what it would do. Writes nothing. */
export const checkImportEndpoint: Omit<Endpoint, "root"> = {
  handler: async (req) => {
    const collection = importableFor(req.user, req.query.collection);

    if (!collection) return refusal("شما به این فهرست دسترسی ندارید.", 403);
    if (Number(req.headers.get("content-length")) > MAXIMUM_FILE_BYTES) return refusal("فایل باید کمتر از ۱۰ مگابایت باشد.", 413);
    const data = new Uint8Array(await req.arrayBuffer?.() ?? []);

    if (data.length > MAXIMUM_FILE_BYTES) return refusal("فایل باید کمتر از ۱۰ مگابایت باشد.", 413);
    const { preview } = await analyseFile(req, collection, data);

    return Response.json(preview satisfies PlanPreview);
  },
  method: "post",
  path: "/check",
};
