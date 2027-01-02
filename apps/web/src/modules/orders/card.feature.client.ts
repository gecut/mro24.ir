"use client";

import { useQuery } from "@tanstack/react-query";
import { useCallback, useRef, useState } from "react";

import type { Tell } from "@/shared/lib";

import { apiQueries, browserApi, readableApiError, rememberPerson, shopQueryClient } from "@/shared/lib/client";

import type { OrderDetail, OrderSummary } from "./_api.types";

import { cancelReasonError } from "./_cancel-reason.util";
import { isPaymentRefused, startPayment } from "./payment-start.service";
import { usePaymentVisit } from "./payment-visit.feature.client";

export type OrderCardOptions = {
  isOpen: boolean;
  /** The order was read again and may have another status or other actions. */
  onChanged: (order: OrderSummary) => void;
  order: OrderSummary;
  tell: Tell;
};

const summaryOf = ({ availableActions, createdAt, finalAmount, id, isPickup, number, status }: OrderDetail): OrderSummary =>
  ({ availableActions, createdAt, finalAmount, id, isPickup, number, status });

const detailKey = (orderId: OrderSummary["id"]) => apiQueries.orders.detail.queryKey({ input: { orderId } });

/** One order of the member: its invoice, which is read when the card opens, paying it again and cancelling it. */
export function useOrderCard({ isOpen, onChanged, order, tell }: OrderCardOptions) {
  const orderId = order.id;
  const [reason, setReason] = useState("");
  // One key for every try, so a payment that is still open is found again and not made twice.
  const payment = useRef<{ paymentKey: string } | null>(null);
  /** When the answer that the cache held for this card came. The card shows it, but no press relies on it. */
  const [cachedAt] = useState(() => shopQueryClient().getQueryState(detailKey(orderId))?.dataUpdatedAt ?? 0);
  const newestCall = useRef(0);
  const { data, dataUpdatedAt, error, refetch } = useQuery({
    enabled: isOpen,
    // The list hears of an answer here, so once for each one, also when it equals the one before, and never of the
    // cache. No `signal`: it hears of it also when the card is gone meanwhile.
    queryFn: async () => {
      const call = ++newestCall.current;
      const isSamePerson = rememberPerson();
      const next = await browserApi.orders.detail({ orderId });

      if (call === newestCall.current && isSamePerson()) onChanged(summaryOf(next));

      return next;
    },
    queryKey: detailKey(orderId),
    staleTime: 0,
  });
  const detail = data ?? null;

  /** The order from the shop, or null when it could not be read. It joins a reading that is on its way. */
  const read = useCallback(async () => {
    const result = await refetch({ cancelRefetch: false });

    return result.isError ? null : (result.data ?? null);
  }, [refetch]);

  /** After a payment, a cancellation or a return: a reading on its way is older than that. */
  const readAgain = useCallback(async () => {
    await shopQueryClient().cancelQueries({ exact: true, queryKey: detailKey(orderId) });

    return read();
  }, [orderId, read]);

  // The payment may have been made at the gateway, so the order is read again on the way back.
  const { begin, end, isBusy, isPending, leaveFor } = usePaymentVisit(useCallback(() => void readAgain(), [readAgain]));

  /** Leads to the gateway, and stays pending on the way there. */
  async function pay() {
    if (!begin()) return;
    try {
      payment.current ??= { paymentKey: crypto.randomUUID() };
      leaveFor((await startPayment(browserApi, payment.current, orderId)).redirectUrl);
    } catch (cause) {
      const refused = isPaymentRefused(cause);

      // An order that cannot be paid any more shows its new status as soon as it is read again.
      if (refused) await readAgain();
      tell({
        description: refused ? "چند دقیقه بعد دوباره تلاش کنید." : readableApiError(cause),
        title: refused ? "اکنون نمی‌توان این سفارش را پرداخت کرد" : "انتقال به درگاه پرداخت ناموفق بود",
        tone: "danger",
      });
      end();
    }
  }

  /** True as soon as the order is cancelled; it is read again after that. */
  async function cancel(): Promise<boolean> {
    if (isBusy()) return false;
    const wrongReason = cancelReasonError(reason);

    if (wrongReason) {
      tell({ title: wrongReason, tone: "warning" });

      return false;
    }
    if (!begin()) return false;
    try {
      await browserApi.orders.cancel({ orderId, reason: reason.trim() });
    } catch (cause) {
      tell({ description: readableApiError(cause), title: "لغو سفارش ناموفق بود", tone: "danger" });
      end();

      return false;
    }
    setReason("");
    tell({ title: "سفارش لغو شد", tone: "success" });
    void readAgain().then(end);

    return true;
  }

  return {
    can: {
      cancel: order.availableActions.includes("cancel"),
      pay: order.availableActions.includes("pay"),
      requestReturn: order.availableActions.includes("request-return"),
      submitRefundDestination: order.availableActions.includes("submit-refund-destination"),
    },
    cancel: {
      /** What a cancellation does, to read before the press. */
      explanation: "با تأیید شما، سفارش لغو و موجودی اقلام بازگردانده می‌شود.",
      reason,
      run: cancel,
      setReason,
    },
    /** The invoice; null until it is read. It may come from the cache while it is read again. */
    detail,
    /** Why the invoice could not be read. */
    error: error ? readableApiError(error) : null,
    /** The invoice, read first when this card has no answer of the shop yet. */
    ensureDetail: async () => (detail && dataUpdatedAt > cachedAt ? detail : await read()),
    /** A payment or a cancellation is on its way. */
    isPending,
    pay,
    refresh: async () => {
      await readAgain();
    },
  };
}

export type OrderCard = ReturnType<typeof useOrderCard>;
