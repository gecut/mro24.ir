"use client";

import { useRef, useState } from "react";

import { ordersPageSize } from "@/shared/lib";
import { browserApi, usePagedList } from "@/shared/lib/client";

import type { OrderPage } from "./_api.types";

import { type OrderStatus, orderStatusLabels } from "./status.util";

/** The choices of the list; null shows every order. */
const statusOptions: ReadonlyArray<{ label: string; value: null | OrderStatus }> = [
  { label: "همه", value: null },
  ...(Object.keys(orderStatusLabels) as OrderStatus[]).map((value) => ({ label: orderStatusLabels[value], value })),
];

/** The orders of the customer, page by page, all or those of one status. The first page of all comes from the server. */
export function useOrderList(initial: OrderPage) {
  const [status, setStatus] = useState<null | OrderStatus>(null);
  // The list reads with the status of this moment, and the state is that of the last render.
  const wanted = useRef<null | OrderStatus>(null);
  const { focusRefFor, message, needsSignIn, page, result, showPage } = usePagedList(
    initial,
    (nextPage) => browserApi.orders.list({
      page: nextPage,
      pageSize: ordersPageSize,
      ...(wanted.current === null ? {} : { status: wanted.current }),
    }),
  );

  function chooseStatus(next: null | OrderStatus) {
    if (next === wanted.current) return;
    wanted.current = next;
    setStatus(next);
    void showPage(1);
  }

  return {
    filter: { choose: chooseStatus, options: statusOptions, status },
    focusRefFor,
    message,
    /** The session ended: lead to the sign-in in place of the error. */
    needsSignIn,
    page,
    result,
    showPage,
  };
}
