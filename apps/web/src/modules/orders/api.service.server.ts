import "server-only";

import { isNotFoundError } from "@/shared/lib";
import { serverApi } from "@/shared/lib/server";

import type { OrderDetail, OrderSummary } from "./_api.types";

/** The most orders that the API gives at once. */
const pageSize = 100;

/** Every order of the member, the newest first. */
export async function loadOrders(): Promise<OrderSummary[]> {
  const { orders } = await serverApi();
  const first = await orders.list({ page: 1, pageSize });
  const others = await Promise.all(Array.from({ length: Math.max(0, first.totalPages - 1) }, (_, index) => orders.list({ page: index + 2, pageSize })));

  return [first, ...others].flatMap(({ items }) => items);
}

/** The order, or `null` when the API answers `NOT_FOUND`; every other error reaches the route error boundary. */
export async function loadOrder(id: number): Promise<OrderDetail | null> {
  const api = await serverApi();

  try {
    return await api.orders.detail({ orderId: id });
  } catch (error) {
    if (isNotFoundError(error)) return null;
    throw error;
  }
}
