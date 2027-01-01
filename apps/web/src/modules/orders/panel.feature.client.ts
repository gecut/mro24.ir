"use client";

import { useCallback, useState } from "react";

import type { OrderSummary } from "./_api.types";

import { matchesFilter, type OrderFilter, orderFilters } from "./status.util";

type OrderId = OrderSummary["id"];

export type OrdersPanelOptions = {
  /** What the server read for this page, the newest first. */
  initial: OrderSummary[];
  /** The order that a link asks for; its card is open. Without one the first card is. */
  openOrderId: null | string;
};

const idsOf = (order: OrderSummary | undefined): OrderId[] => (order ? [order.id] : []);

/** The orders of the member with their filter, and which cards are open. */
export function useOrdersPanel({ initial, openOrderId }: OrdersPanelOptions) {
  const [orders, setOrders] = useState(initial);
  const [filter, setFilter] = useState<OrderFilter>("all");
  const linked = orders.find(({ id }) => String(id) === openOrderId);
  const [openIds, setOpenIds] = useState<ReadonlySet<OrderId>>(() => new Set(idsOf(linked ?? orders[0])));
  const [lastLink, setLastLink] = useState(openOrderId);

  // A link that was followed while the page is open: its card opens, whatever the filter hid.
  if (lastLink !== openOrderId) {
    setLastLink(openOrderId);
    if (linked) {
      setFilter("all");
      setOpenIds(new Set([...openIds, linked.id]));
    }
  }

  return {
    /** Every order, whatever the filter says. */
    all: orders,
    filter: { choose: setFilter, current: filter, options: orderFilters },
    isOpen: (id: OrderId) => openIds.has(id),
    /** The order of the link, to bring into view. */
    linkedId: linked?.id ?? null,
    /** Takes an order that was read again. */
    onChanged: useCallback((next: OrderSummary) => setOrders((now) => now.map((order) => (order.id === next.id ? next : order))), []),
    setOpen: (id: OrderId, isOpen: boolean) => setOpenIds((now) => {
      const next = new Set(now);

      if (isOpen) next.add(id);
      else next.delete(id);

      return next;
    }),
    shown: orders.filter(({ status }) => matchesFilter(status, filter)),
  };
}

export type OrdersPanel = ReturnType<typeof useOrdersPanel>;
