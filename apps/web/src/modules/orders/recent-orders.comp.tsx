import { formatDate } from "@/shared/lib";
import { Price } from "@/shared/ui";

import type { OrderSummary } from "./_api.types";

import { OrderStatusChip } from "./_status-chip.comp";
import { isConfirmedOrder } from "./status.util";

/** The last three orders that the shop has, for the overview of the account. */
export function RecentOrders({ orders }: { orders: OrderSummary[] }) {
  const recent = orders.filter(({ status }) => isConfirmedOrder(status)).slice(0, 3);

  if (recent.length === 0) return <p className="text-xs text-muted">سفارش ثبت‌شده یا تأییدشده‌ای یافت نشد.</p>;

  return (
    <div className="space-y-2.5">
      {recent.map((order) => (
        <div key={order.id} className="flex flex-wrap items-center justify-between gap-3 rounded-[16px] bg-background p-4 text-xs sm:rounded-lg">
          <div>
            <p className="font-extrabold text-foreground">{order.number}</p>
            <p className="text-muted">{formatDate(order.createdAt)}</p>
          </div>
          <OrderStatusChip status={order.status} />
          <span className="text-[11px] font-semibold text-foreground">
            <Price amount={order.finalAmount} />
          </span>
        </div>
      ))}
    </div>
  );
}
