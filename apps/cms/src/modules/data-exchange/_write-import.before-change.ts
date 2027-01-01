import type { CollectionBeforeChangeHook } from "payload";

import { APIError } from "payload";

import { staffActor, writeCmsEvent } from "@/shared/lib";

import { analyseFile, MAXIMUM_FILE_BYTES } from "./_analyse.service";
import { lockRecords, writePlan } from "./_write-plan.service";
import { importableFor } from "./exchange.access";

/**
 * Writes the file in the transaction of its own record, all rows or none. The writer of the plugin commits each row
 * alone, so a file that fails in the middle would leave half of it in the shop; `disableJobsQueue` and the missing
 * `status` keep that writer out.
 */
export const writeImport: CollectionBeforeChangeHook = async ({ data, operation, req }) => {
  if (operation !== "create") return data;
  const { confirmation, ...record } = data;
  const collection = importableFor(req.user, record.collectionSlug);
  const file = req.file?.data;

  if (!collection) throw new APIError("این فهرست از فایل وارد نمی‌شود.", 403);
  if (!file?.length || file.length > MAXIMUM_FILE_BYTES) throw new APIError("یک فایل CSV تا ۱۰ مگابایت انتخاب کنید.", 400);
  const seen = await analyseFile(req, collection, file);

  await lockRecords(req, collection, seen.plan.rows.flatMap(({ id }) => id ?? []));
  // Read again now that nobody else can change these entries: an order may have taken stock a moment ago.
  const analysis = await analyseFile(req, collection, file);

  if (analysis.preview.confirmation === null) {
    throw new APIError(analysis.preview.problems[0]?.message ?? "در این فایل چیزی تغییر نکرده است.", 400);
  }
  if (analysis.preview.confirmation !== confirmation) {
    throw new APIError("هیچ تغییری ثبت نشد. فایل یا سایت بعد از پیش‌نمایش عوض شده است. فایل را دوباره انتخاب کنید.", 409);
  }
  await writePlan(req, collection, analysis);
  const { rows } = analysis.preview;
  const createdCount = rows.filter(({ id }) => id === null).length;

  writeCmsEvent("success", {
    completed: rows.length,
    event: "cms.data.imported",
    scope: collection,
    staffId: String(req.user?.id),
  }, "Data file imported");

  return {
    ...record,
    changes: rows,
    createdCount,
    importedBy: staffActor(req.user)?.actorName,
    updatedCount: rows.length - createdCount,
  };
};
