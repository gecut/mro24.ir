import { Chip } from "@heroui/react";

import { type OrderStatus, orderStatusLabels } from "./status.util";

const statusClasses: Record<OrderStatus, string> = {
  cancelled: "bg-red-600! text-white!",
  delivered: "bg-primary! text-primary-foreground!",
  expired: "bg-red-600! text-white!",
  paid: "bg-primary! text-primary-foreground!",
  "pending-payment": "bg-default/30! text-foreground!",
  processing: "bg-amber-400! text-zinc-950!",
  shipped: "bg-primary! text-primary-foreground!",
};

export function OrderStatusChip({ status }: { status: OrderStatus }) {
  return (
    <Chip className={`rounded-lg px-3 py-1 text-xs font-bold ${statusClasses[status]}`} size="sm" variant="primary">
      {orderStatusLabels[status]}
    </Chip>
  );
}
