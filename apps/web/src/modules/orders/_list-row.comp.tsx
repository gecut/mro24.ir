import { Card } from "@heroui/react";
import Link from "next/link";

import { AccountSurface } from "@/modules/account";
import { formatDate } from "@/shared/lib";
import { CodeText, Money } from "@/shared/ui";

import type { OrderSummary } from "./_api.types";

import { OrderStatusChip } from "./status-chip.comp";

export type OrderListRowProps = {
  order: Pick<
    OrderSummary,
    "createdAt" | "finalAmount" | "id" | "isPickup" | "number" | "status"
  >;
};

/** One order in the customer's list: its number, date, final amount and status. */
export function OrderListRow({ order }: OrderListRowProps) {
  return (
    <Link className="group rounded-surface block h-full" href={`/profile/orders/${order.id}`}>
      <AccountSurface className="h-full">
        <Card.Content className="grid gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="flex flex-wrap items-baseline gap-x-3">
              <span className="font-semibold">
                سفارش <CodeText>{order.number}</CodeText>
              </span>
              <span className="type-caption text-muted">{formatDate(order.createdAt)}</span>
            </p>
            <OrderStatusChip isPickup={order.isPickup} status={order.status} />
          </div>
          <p className="type-caption flex items-center justify-between gap-2">
            <span className="text-muted">مبلغ نهایی</span>
            <span className="type-body font-semibold">
              <Money amount={order.finalAmount} />
            </span>
          </p>
          {/* The whole card is the link; this is its sign, not a second one. */}
          <span
            aria-hidden="true"
            className="bg-surface type-caption min-h-control rounded-soft duration-fast pointer-fine:group-hover:bg-surface-tertiary flex items-center justify-center font-semibold transition-colors"
          >
            جزئیات سفارش
          </span>
        </Card.Content>
      </AccountSurface>
    </Link>
  );
}
