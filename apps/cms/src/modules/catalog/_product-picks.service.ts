import type { PayloadRequest } from "payload";

import { type SQL, sql } from "@payloadcms/db-postgres/drizzle";

import { readPostgres } from "@/shared/lib";

import { loadProductCards } from "./_product-cards.service";
import { variantOffers } from "./_variant-offers.service";

/** How many products each short list of the shop has at most. */
const PICKS = 12;

/** The best sellers of the last 30 days first, then the newest. */
const bestFirst = sql`product.sales_score DESC, product.created_at DESC, product.id DESC`;

const isInStock = sql`EXISTS (
  SELECT 1 FROM product_variants AS variant
  WHERE variant.product_id = product.id AND variant.active AND variant.stock_quantity > 0
)`;

async function pickIds(req: PayloadRequest, statement: SQL): Promise<number[]> {
  return (await readPostgres<{ id: number }>(req.payload, statement)).map(({ id }) => id);
}

/** The published products in stock that sold in the last 30 days. */
export async function loadBestSellers(req: PayloadRequest, now: Date) {
  const ids = await pickIds(req, sql`
    SELECT product.id FROM products AS product
    WHERE product.status = 'published' AND product.sales_score > 0 AND ${isInStock}
    ORDER BY ${bestFirst} LIMIT ${PICKS}
  `);

  return loadProductCards(req, ids, now);
}

/** The published products in stock with a sale that runs at `now`, with its end. The one that ends first leads. */
export async function loadOffers(req: PayloadRequest, now: Date) {
  const rows = await readPostgres<{ endsAt: Date | string; id: number }>(req.payload, sql`
    SELECT product.id, min(offer.sale_until) AS "endsAt"
    FROM products AS product
    JOIN (${variantOffers(now)}) AS offer ON offer.product_id = product.id
    WHERE product.status = 'published' AND offer.on_sale AND offer.in_stock
    GROUP BY product.id
    ORDER BY min(offer.sale_until), product.id LIMIT ${PICKS}
  `);
  const endById = new Map(rows.map(({ endsAt, id }) => [id, new Date(endsAt).toISOString()]));
  const cards = await loadProductCards(req, [...endById.keys()], now);

  return cards.flatMap((card) => {
    const saleEndsAt = endById.get(card.id);

    return saleEndsAt === undefined ? [] : [{ ...card, saleEndsAt }];
  });
}

/** Published products in stock that share an active category with `productIds`, without these products. */
export async function loadSuggestions(req: PayloadRequest, productIds: number[], now: Date) {
  const known = sql.join(productIds.map((id) => sql`${id}::int`), sql`, `);
  const ids = await pickIds(req, sql`
    SELECT product.id FROM products AS product
    WHERE product.status = 'published' AND product.id NOT IN (${known}) AND ${isInStock} AND EXISTS (
      SELECT 1
      FROM product_categories AS link
      JOIN categories AS category ON category.id = link.category_id AND category.active
      JOIN product_categories AS known_link ON known_link.category_id = link.category_id
      WHERE link.product_id = product.id AND known_link.product_id IN (${known})
    )
    ORDER BY ${bestFirst} LIMIT ${PICKS}
  `);

  return loadProductCards(req, ids, now);
}
