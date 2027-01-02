"use client";

import { useQuery } from "@tanstack/react-query";
import { useRef, useState } from "react";

import type { Tell } from "@/shared/lib";

import { apiQueries, clientEnv, readableApiError } from "@/shared/lib/client";

import type { OrderDetail, OrderReturn, ReturnOptions } from "./_api.types";
import type { ReturnFormContext, UnansweredReturn } from "./_return.types";

import { openReturn, type ReturnOpening } from "./_return-opening.service";

export type OrderReturnsOptions = {
  /** The requests that the order has now. */
  order: Pick<OrderDetail, "id" | "returns">;
  /** Reads the order again, with its requests and its actions. */
  refreshOrder: () => Promise<void>;
  tell: Tell;
};

const refused = "درخواست مرجوعی ممکن نیست";

/** Whether goods of an order can go back, and what the form of the next request needs. */
export function useOrderReturns({ order, refreshOrder, tell }: OrderReturnsOptions) {
  /** Asked only by a press or after a request, never by itself, and not kept for a later card. */
  const { data, isError, refetch } = useQuery({
    ...apiQueries.returns.options.queryOptions({ input: { orderId: order.id } }),
    enabled: false,
    gcTime: 0,
    staleTime: 0,
  });
  const [isOpening, setOpening] = useState(false);
  // A ref beside `isOpening`, because two presses can come before the page is drawn again.
  const isBusy = useRef(false);
  const [unanswered, setUnanswered] = useState<null | UnansweredReturn>(null);
  const options: null | ReturnOptions = isError ? null : (data ?? null);

  async function readOptions() {
    const result = await refetch();

    if (result.isError) {
      tell({ description: readableApiError(result.error), title: "شرایط مرجوعی خوانده نشد", tone: "danger" });

      return null;
    }

    return result.data ?? null;
  }

  async function open(): Promise<ReturnOpening["kind"]> {
    // The press before it is still being answered.
    if (isBusy.current) return "unread";
    isBusy.current = true;
    setOpening(true);
    const opening = await openReturn(readOptions);

    if (opening.kind === "refused") {
      tell({ description: opening.message, title: refused, tone: "warning" });
      await refreshOrder();
    }
    isBusy.current = false;
    setOpening(false);

    return opening.kind;
  }

  async function refresh() {
    const [next] = await Promise.all([readOptions(), refreshOrder()]);

    return next;
  }

  const formContext: ReturnFormContext = {
    knownReturnIds: order.returns.map(({ id }) => id),
    onOutdated: async (reason) => {
      const next = await refresh();

      if (next?.refusal === null) return true;
      tell({ description: reason, title: refused, tone: "danger" });

      return false;
    },
    onSent: async () => {
      await refresh();
      tell({ description: "پاسخ فروشگاه را در همین سفارش می‌بینید.", title: "درخواست مرجوعی شما ثبت شد", tone: "success" });
    },
    onUnanswered: setUnanswered,
    orderId: order.id,
    unanswered,
  };

  return {
    /** What `useOrderReturnForm` needs from the order. */
    formContext,
    /** An `open` is on its way. */
    isOpening,
    /**
     * Asks whether the form may open. `form`: it may. `refused`: the customer was told why, and the order was read again,
     * so the button may be gone. `unread`: the shop did not answer, and the next press tries again.
     */
    open,
    /** The choices of the form; null while they are not known. */
    options,
    /** The address of a photo of a request. The browser sends the session cookie with an image. */
    photoUrl: (photoId: OrderReturn["photoIds"][number]) => `${clientEnv.apiUrl}/returns/photos/${photoId}`,
  };
}

export type OrderReturns = ReturnType<typeof useOrderReturns>;
