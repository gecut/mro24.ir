import type { PayloadRequest } from "payload";

import { sql } from "@payloadcms/db-postgres";

import { revalidator, stockChangeTags } from "@/modules/integration";
import { enqueueProductSearchSync } from "@/modules/search";
import { readCommercePolicy } from "@/modules/settings";
import { postgresTransaction } from "@/shared/lib";

import { StockError } from "./stock.errors";

/**
 * The only module that changes `product_variants.stock_quantity`. Every change
 * runs in the caller's transaction as one conditional statement, so parallel
 * decrements can never drive stock below zero. A transaction that changes
 * several variants takes them in id order, or two of them could deadlock.
 */

export type StockReason = "order-placed" | "order-cancelled" | "order-expired" | "refund-restock" | "return" | "manual-count" | "correction";

export type StockActor = { type: "customer" | "staff" | "service" | "system"; id: string | null };

type ReleaseReason = Extract<StockReason, "order-cancelled" | "order-expired" | "refund-restock" | "return">;

/**
 * Queues the alert of the admins when a sale takes the stock from above the alert level to it or below. The sales after
 * that queue nothing, and neither does a number that staff type into the form of the model: they know it already.
 */
async function queueLowStockAlert(
  req: PayloadRequest,
  { delta, quantity, variantId, }: { delta: number; quantity: number; variantId: number },
): Promise<void> {
  if (delta > 0) return;
  const { inventory: { lowStockThreshold, }, } = await readCommercePolicy(req);

  if (quantity > lowStockThreshold || quantity - delta <= lowStockThreshold) return;
  await req.payload.create({
    collection: "outbox-events",
    data: {
      aggregate: "product-variant",
      aggregateId: String(variantId),
      nextAttemptAt: new Date().toISOString(),
      payload: { quantity, variantId, },
      status: "pending",
      type: "inventory.low-stock",
    },
    // System write: the customer who places the order cannot create outbox rows.
    overrideAccess: true,
    req,
  });
}

/** Runs in the caller's transaction. Throws StockError("INSUFFICIENT_STOCK") when a negative delta cannot be applied. */
export async function adjustStock(
  req: PayloadRequest,
  input: { actor: StockActor; delta: number; orderId?: number; reason: StockReason; variantId: number },
): Promise<void> {
  const { delta, variantId, } = input;

  if (delta === 0) throw new RangeError("STOCK_DELTA_ZERO");
  const result = await postgresTransaction(req).execute<{ id: number; product_id: number; stock_quantity: number | string }>(delta < 0
    ? sql`
      UPDATE product_variants
      SET stock_quantity = stock_quantity + ${delta}, updated_at = now()
      WHERE id = ${variantId}
        AND active = true
        AND stock_quantity + ${delta} >= 0
      RETURNING id, product_id, stock_quantity
    `
    : sql`
      UPDATE product_variants
      SET stock_quantity = stock_quantity + ${delta}, updated_at = now()
      WHERE id = ${variantId}
      RETURNING id, product_id, stock_quantity
    `);
  const row = result.rows[0];

  if (!row) {
    // A restock of a deleted variant has nothing to restore.
    if (delta > 0) return;
    throw new StockError("INSUFFICIENT_STOCK");
  }
  const quantity = Number(row.stock_quantity);

  // The search filters by stock and the storefront shows it, and this write passes no hook of the collection.
  await enqueueProductSearchSync(req, row.product_id);
  await queueLowStockAlert(req, { delta, quantity, variantId, });
  revalidator.enqueue(req, { tags: stockChangeTags({ before: quantity - delta, productId: row.product_id, quantity, }), });
}

/**
 * Brings models to what the warehouse counted at `countedAt`. The shop had already sold the units of the orders that
 * still hold stock and left later than that, and the warehouse enters an order only when it ships it, so those units are
 * taken off the count. Returns the models whose stock changed; the caller tells the search and the storefront, once for
 * all its batches. Runs in the caller's transaction: an order that is placed meanwhile waits for the lock and then sells
 * from the new number.
 */
export async function applyStockCounts(
  req: PayloadRequest,
  { countedAt, counts, }: { countedAt: Date; counts: readonly { quantity: number; variantId: number }[] },
): Promise<{ after: number; before: number; productId: number; variantId: number }[]> {
  if (counts.length === 0) return [];
  const database = postgresTransaction(req);
  const ids = sql.join(counts.map(({ variantId, }) => sql`${variantId}`), sql`, `);
  const models = await database.execute<{ id: number; product_id: number; stock_quantity: number | string }>(sql`
    SELECT id, product_id, stock_quantity
    FROM product_variants
    WHERE id IN (${ids})
    ORDER BY id
    FOR NO KEY UPDATE
  `);
  // After the lock, so an order that was placed until then counts.
  const held = await database.execute<{ quantity: number | string; variant_id: number }>(sql`
    SELECT item.variant_id, SUM(item.quantity) AS quantity
    FROM order_items AS item
    JOIN orders ON orders.id = item.order_id
    WHERE item.variant_id IN (${ids})
      AND orders.stock_released_at IS NULL
      AND COALESCE(orders.shipped_at, orders.delivered_at, 'infinity') > ${countedAt.toISOString()}::timestamptz
    GROUP BY item.variant_id
  `);
  const heldBy = new Map(held.rows.map(({ quantity, variant_id, }) => [variant_id, Number(quantity)]));
  const countOf = new Map(counts.map(({ quantity, variantId, }) => [variantId, quantity]));
  const changes = models.rows.flatMap(({ id, product_id, stock_quantity, }) => {
    const after = Math.max(0, (countOf.get(id) ?? 0) - (heldBy.get(id) ?? 0));
    const before = Number(stock_quantity);

    return after === before ? [] : [{ after, before, productId: product_id, variantId: id, }];
  });

  if (changes.length > 0) {
    await database.execute(sql`
      UPDATE product_variants AS model
      SET stock_quantity = change.quantity, updated_at = now()
      FROM (VALUES ${sql.join(changes.map(({ after, variantId, }) => sql`(${variantId}::int, ${after}::int)`), sql`, `)}) AS change (id, quantity)
      WHERE model.id = change.id
    `);
  }

  return changes;
}

/** Adds every order item quantity back and sets orders.stock_released_at. Throws StockError("STOCK_ALREADY_RELEASED") when it is already set. */
export async function releaseOrderStock(
  req: PayloadRequest,
  input: { actor: StockActor; orderId: number; reason: ReleaseReason },
): Promise<void> {
  const database = postgresTransaction(req);
  const released = await database.execute<{ id: number }>(sql`
    UPDATE orders
    SET stock_released_at = now(), updated_at = now()
    WHERE id = ${input.orderId}
      AND stock_released_at IS NULL
    RETURNING id
  `);

  if (released.rows.length !== 1) throw new StockError("STOCK_ALREADY_RELEASED");
  const items = await database.execute<{ quantity: number | string; variant_id: number }>(sql`
    SELECT variant_id, quantity
    FROM order_items
    WHERE order_id = ${input.orderId}
      AND variant_id IS NOT NULL
    ORDER BY variant_id
  `);

  for (const item of items.rows) {
    await adjustStock(req, {
      actor: input.actor,
      delta: Number(item.quantity),
      orderId: input.orderId,
      reason: input.reason,
      variantId: item.variant_id,
    });
  }
}
