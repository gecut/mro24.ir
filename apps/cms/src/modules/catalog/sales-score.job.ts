import type { PayloadRequest, TaskConfig } from "payload";

import { sql } from "@payloadcms/db-postgres/drizzle";

import type { Revalidator } from "@nexload-sdk/payload-revalidate";

import { revalidator, salesScoreTags } from "@/modules/integration";
import { enqueueProductSearchSyncs } from "@/modules/search";
import { postgresTransaction, withCmsJob } from "@/shared/lib";
import { withTransaction } from "@nexload-sdk/payload-hooks";

import { recentlySoldItems } from "./recent-sales.service";

const JOB = "refreshSalesScores";

type SalesScoreTaskContract = {
  input: Record<string, never>
  output: { synced: number }
};

/**
 * Writes the units that each product sold in the last 30 days and the number of wish lists that hold it, only where one
 * of them changed. It leaves `updated_at` alone, because nobody edited the product. The rows are locked in id order, as checkout locks them.
 */
export async function refreshSalesScores(
  req: PayloadRequest,
  now: Date,
  revalidate: Pick<Revalidator, "enqueue">,
): Promise<SalesScoreTaskContract["output"]> {
  const changed = await withTransaction(req, async () => {
    const { rows } = await postgresTransaction(req).execute<{ id: number }>(sql`
      WITH sold AS (
        SELECT item.product_id, sum(item.quantity) AS quantity
        ${recentlySoldItems(now)} AND item.product_id IS NOT NULL
        GROUP BY item.product_id
      ), wished AS (
        SELECT product_id, count(*) AS wishes FROM wishlist_items GROUP BY product_id
      ), changed AS (
        SELECT product.id, coalesce(sold.quantity, 0) AS quantity, coalesce(wished.wishes, 0) AS wishes
        FROM products AS product
        LEFT JOIN sold ON sold.product_id = product.id
        LEFT JOIN wished ON wished.product_id = product.id
        WHERE product.sales_score <> coalesce(sold.quantity, 0) OR product.popularity_score <> coalesce(wished.wishes, 0)
        ORDER BY product.id
        FOR UPDATE OF product
      )
      UPDATE products
      SET sales_score = changed.quantity, popularity_score = changed.wishes
      FROM changed
      WHERE products.id = changed.id
      RETURNING products.id
    `);

    const ids = rows.map(({ id }) => id);

    await enqueueProductSearchSyncs(req, ids);

    return ids;
  });

  // One message for the whole run. It never fails: a storefront that does not answer keeps its pages until their time ends.
  if (changed.length > 0) revalidate.enqueue(req, { tags: salesScoreTags(), });

  return { synced: changed.length, };
}

/** Counts what each product sold lately and how many people want it, for «پرفروش‌ترین» and «محبوب‌ترین». `synced` counts the products whose number changed. */
export const salesScoreJob: TaskConfig<SalesScoreTaskContract> = {
  slug: JOB,
  schedule: [{ cron: "0 * * * *", queue: "commerce-catalog", }],
  handler: async ({ req, }) => withCmsJob(
    req,
    JOB,
    async () => ({ output: await refreshSalesScores(req, new Date(), revalidator), }),
  ),
  inputSchema: [],
  outputSchema: [{ name: "synced", type: "number", required: true, }],
};
