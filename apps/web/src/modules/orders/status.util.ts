import { match } from "ts-pattern";

export const orderStatusLabels = {
  "pending-payment": "در انتظار پرداخت",
  paid: "ثبت‌شده",
  processing: "در حال آماده‌سازی",
  shipped: "ارسال‌شده",
  delivered: "تحویل‌شده",
  cancelled: "لغوشده",
  expired: "منقضی‌شده",
} as const;

export type OrderStatus = keyof typeof orderStatusLabels;

/** The shop has the order: it is paid and nobody took it back. */
export function isConfirmedOrder(status: OrderStatus): boolean {
  return match(status)
    .with("paid", "processing", "shipped", "delivered", () => true)
    .with("pending-payment", "cancelled", "expired", () => false)
    .exhaustive();
}

/** The choices above the orders. */
export const orderFilters = [
  { id: "all", label: "همه" },
  { id: "confirmed", label: "تأییدشده" },
  { id: "unconfirmed", label: "تأییدنشده" },
  { id: "pending-payment", label: "در انتظار پرداخت" },
  { id: "processing", label: "در حال آماده‌سازی" },
  { id: "delivered", label: "تحویل‌شده" },
] as const;

export type OrderFilter = (typeof orderFilters)[number]["id"];

export function matchesFilter(status: OrderStatus, filter: OrderFilter): boolean {
  return match(filter)
    .with("all", () => true)
    .with("confirmed", () => isConfirmedOrder(status))
    .with("unconfirmed", () => !isConfirmedOrder(status))
    .with("pending-payment", "processing", "delivered", (wanted) => status === wanted)
    .exhaustive();
}
