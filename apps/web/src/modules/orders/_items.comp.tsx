import { Card } from "@heroui/react";
import Link from "next/link";
import { match } from "ts-pattern";

import { AccountStatusChip, AccountSurface } from "@/modules/account";
import { WriteReview } from "@/modules/reviews";
import { formatNumber } from "@/shared/lib";
import { CodeText, Money } from "@/shared/ui";

import type { OrderDetail } from "./_api.types";

type OrderItem = OrderDetail["items"][number];

/** Why the unit price was below the normal one, or null when it was the normal one. */
function priceNote(
  source: OrderItem["pricingSnapshot"]["source"],
): null | string {
  return match(source)
    .with("base", () => null)
    .with("sale", () => "قیمت حراج")
    .with("tier", () => "قیمت تعدادی اعمال شده")
    .exhaustive();
}

/** Two models of one product stand on two lines, and a product takes one review. */
function reviewedBefore(items: OrderItem[], index: number): boolean {
  const productId = items[index]?.productSnapshot.productId;

  return items.findIndex(({ productSnapshot }) => productSnapshot.productId === productId) < index;
}

/** The lines of an order with the names and the prices it recorded. */
export function OrderItems({ canReview = false, items }: { /** The goods reached the customer. */ canReview?: boolean; items: OrderItem[] }) {
  return (
    <section>
      <h2 className="type-section-title">اقلام سفارش</h2>
      <ul className="mt-4 grid gap-3">
        {items.map((item, index) => {
          const note = priceNote(item.pricingSnapshot.source);

          return (
            <li key={String(item.id)}>
              <AccountSurface>
                <Card.Content className="grid gap-3 sm:grid-cols-[1fr_auto]">
                  <div className="min-w-0">
                    <Link
                      className="hover:text-accent min-h-control-sm inline-flex items-center font-semibold"
                      href={`/shop/${item.productSnapshot.slug}`}
                    >
                      {item.productSnapshot.title}
                    </Link>
                    <p className="type-caption text-muted mt-1">
                      {item.productSnapshot.variantTitle} ·{" "}
                      <CodeText>{item.productSnapshot.sku}</CodeText>
                    </p>
                  </div>
                  <div className="sm:text-end">
                    <p className="font-semibold">
                      <Money amount={item.lineTotal} />
                    </p>
                    <p className="type-caption text-muted mt-1">
                      {formatNumber(item.quantity)} عدد، هر عدد{" "}
                      <Money amount={item.unitPrice} />
                    </p>
                  </div>
                  {note ? (
                    <AccountStatusChip status="success">
                      {note}
                    </AccountStatusChip>
                  ) : null}
                  {canReview && item.productSnapshot.productId != null && !reviewedBefore(items, index) ? (
                    <WriteReview className="sm:col-span-2" productId={item.productSnapshot.productId} productTitle={item.productSnapshot.title} />
                  ) : null}
                </Card.Content>
              </AccountSurface>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
