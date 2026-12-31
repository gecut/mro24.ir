import { sql } from "@payloadcms/db-postgres";

import type { ShopRule } from "./rule";

const saleRuns = (now: Date) => {
  const moment = now.toISOString();

  return sql`(sale_price IS NOT NULL AND sale_from <= ${moment} AND ${moment} < sale_until)`;
};

/** What the catalog counts, who waits for what, and what must not happen after the seed. */
export function shopRules(now: Date): readonly ShopRule[] {
  const moment = now.toISOString();

  return [
    {
      broken: sql`
        SELECT review.id FROM reviews AS review
        LEFT JOIN orders ON orders.id = review.order_id
        WHERE (review.source = 'order') IS DISTINCT FROM (orders.id IS NOT NULL)
          OR (orders.id IS NOT NULL AND (orders.customer_id <> review.customer_id OR review.created_at < orders.created_at))
          OR (review.status = 'pending') <> (review.moderated_at IS NULL)`,
      rule: "a review of a buyer belongs to the order it is about",
    },
    {
      broken: sql`SELECT id FROM reviews WHERE show_on_home AND status <> 'approved'`,
      rule: "the home page shows only approved reviews",
    },
    {
      broken: sql`SELECT id FROM product_variants WHERE sale_live IS DISTINCT FROM ${saleRuns(now)}`,
      rule: "a sale is live exactly in its window",
    },
    {
      broken: sql`
        SELECT product.id FROM products AS product
        LEFT JOIN (
          SELECT item.product_id, sum(item.quantity) AS sold FROM order_items AS item JOIN orders ON orders.id = item.order_id
          WHERE orders.status IN ('paid', 'processing', 'shipped', 'delivered')
            AND (orders.created_at AT TIME ZONE 'Asia/Tehran')::date > (${moment}::timestamptz AT TIME ZONE 'Asia/Tehran')::date - 30
          GROUP BY item.product_id
        ) AS lately ON lately.product_id = product.id
        WHERE product.sales_score <> coalesce(lately.sold, 0)`,
      rule: "the sales score is what the product sold in 30 days",
    },
    {
      broken: sql`SELECT id FROM product_variants WHERE stock_quantity < 0`,
      rule: "no stock is below zero",
    },
    {
      broken: sql`
        SELECT alert.id FROM stock_alerts AS alert
        JOIN product_variants AS variant ON variant.id = alert.variant_id
        JOIN customers AS customer ON customer.id = alert.customer_id
        WHERE (alert.status = 'waiting' AND variant.stock_quantity > 0)
          OR (alert.status = 'notified') <> (alert.notified_at IS NOT NULL)
          OR alert.notified_at < alert.requested_at OR alert.requested_at < customer.created_at`,
      rule: "people wait only for what is sold out",
    },
    {
      broken: sql`
        SELECT id FROM orders WHERE created_at > ${moment}
        UNION ALL SELECT id FROM order_events WHERE created_at > ${moment}
        UNION ALL SELECT id FROM order_returns WHERE created_at > ${moment} OR decided_at > ${moment} OR closed_at > ${moment}
        UNION ALL SELECT id FROM payments WHERE paid_at > ${moment}
        UNION ALL SELECT id FROM reviews WHERE created_at > ${moment} OR moderated_at > ${moment}
        UNION ALL SELECT id FROM stock_alerts WHERE requested_at > ${moment} OR notified_at > ${moment}
        UNION ALL SELECT id FROM articles WHERE published_at > ${moment}`,
      rule: "nothing happened in the future",
    },
    { broken: sql`SELECT id FROM outbox_events WHERE status <> 'delivered'`, rule: "every event is delivered", },
    {
      broken: sql`SELECT id FROM payment_attempts WHERE status IN ('created', 'redirected', 'verifying', 'awaiting-review')`,
      rule: "no payment is on its way",
    },
    { broken: sql`SELECT id FROM payment_events WHERE dispatched_at IS NULL`, rule: "every payment event is handled", },
    { broken: sql`SELECT id FROM payment_tasks`, rule: "no payment task waits", },
    { broken: sql`SELECT id FROM payment_methods`, rule: "there is no payment method", },
    { broken: sql`SELECT id FROM sms_providers`, rule: "there is no SMS provider", },
    { broken: sql`SELECT id FROM sms_messages`, rule: "no SMS waits", },
  ];
}
