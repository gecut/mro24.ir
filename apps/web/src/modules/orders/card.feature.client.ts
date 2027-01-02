"use client";

import { type QueryClient, useQuery } from "@tanstack/react-query";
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

const detailQuery = (orderId: OrderSummary["id"]) => shopQueryClient().getQueryCache().find({ exact: true, queryKey: detailKey(orderId) });

/** How often a press joins the newer reading of the order before it gives up. */
const readingRounds = 3;

/** The newest call for each order. Beside the client and not in the card: a card that comes back joins the reading of the one before. */
const newestCalls = new WeakMap<QueryClient, Map<OrderSummary["id"], symbol>>();

/** Call it when a reading starts; the returned check is false as soon as a later reading of this order has started. */
function beginReading(orderId: OrderSummary["id"]): () => boolean {
  const client = shopQueryClient();
  const calls = newestCalls.get(client) ?? new Map<OrderSummary["id"], symbol>();
  const call = Symbol();

  newestCalls.set(client, calls.set(orderId, call));

  return () => calls.get(orderId) === call;
}

/** One order of the member: its invoice, which is read when the card opens, paying it again and cancelling it. */
export function useOrderCard({ isOpen, onChanged, order, tell }: OrderCardOptions) {
  const orderId = order.id;
  const [reason, setReason] = useState("");
  /** Which of the two is pending: a payment, or else a cancellation. */
  const [isPayment, setPayment] = useState(false);
  // One key for every try, so a payment that is still open is found again and not made twice.
  const payment = useRef<{ paymentKey: string } | null>(null);
  /** What the cache held when this card came. The card shows it, but no press relies on it. */
  const [cached] = useState(() => {
    const query = detailQuery(orderId);

    return { answers: query?.state.dataUpdateCount ?? 0, query };
  });
  const { data, error, refetch } = useQuery({
    enabled: isOpen,
    // A page that Next keeps has no observer while it is hidden. A collected invoice would unmount the open return or
    // refund form, with what was typed into it. A sign-in or a sign-out still removes it.
    gcTime: Infinity,
    // The list hears of an answer here, so once for each one, also when it equals the one before, and never of the
    // cache. No `signal`: it hears of it also when the card is gone meanwhile.
    queryFn: async () => {
      const isNewest = beginReading(orderId);
      const isSamePerson = rememberPerson();
      const next = await browserApi.orders.detail({ orderId });

      if (isNewest() && isSamePerson()) onChanged(summaryOf(next));

      return next;
    },
    queryKey: detailKey(orderId),
    staleTime: 0,
  });
  /**
   * Whether the data of the cache is an answer that came after the card did. Answers are counted and not timed, because the
   * clock of a device can stand or go back. A query that was removed and made anew counts from nought.
   */
  const isAnswered = useCallback(() => {
    const query = detailQuery(orderId);

    return query !== undefined && (query !== cached.query || query.state.dataUpdateCount !== cached.answers);
  }, [cached, orderId]);
  /** A reading failed and the card has nothing but the cache: it says why, as it does without one. */
  const detail = error && !isAnswered() ? null : (data ?? null);

  /**
   * The order from the shop, never from the cache. It joins a reading on its way, and when a newer one cancels it, it joins
   * that one. An `error` says why it could not be read. Neither: somebody signed in or out meanwhile.
   */
  const read = useCallback(async (): Promise<{ detail?: OrderDetail; error?: unknown }> => {
    const isSamePerson = rememberPerson();

    for (let round = 0; round < readingRounds; round += 1) {
      // A cancelled reading puts the failure of an earlier one back, which is not the answer to this press.
      const failures = detailQuery(orderId)?.state.errorUpdateCount ?? 0;
      const result = await refetch({ cancelRefetch: false });

      if (!isSamePerson()) return {};
      if (result.isError && !result.isFetching && result.errorUpdateCount !== failures) return { error: result.error };
      if (result.data && isAnswered()) return { detail: result.data };
    }

    return { error: new Error("Each reading of the order was cancelled.") };
  }, [isAnswered, orderId, refetch]);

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
    setPayment(true);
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
    setPayment(false);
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
    /**
     * The invoice for a press, read first when this card has no answer of the shop yet. Null: the customer was told that it
     * could not be read, and the next press tries again; or somebody signed in or out meanwhile.
     */
    ensureDetail: async () => {
      if (detail && isAnswered()) return detail;
      const reading = await read();

      if (reading.error) tell({ description: readableApiError(reading.error), title: "سفارش خوانده نشد", tone: "danger" });

      return reading.detail ?? null;
    },
    /** A payment is on its way, up to the gateway. */
    isPaying: isPending && isPayment,
    /** A payment or a cancellation is on its way. */
    isPending,
    pay,
    refresh: async () => {
      await readAgain();
    },
  };
}

export type OrderCard = ReturnType<typeof useOrderCard>;
