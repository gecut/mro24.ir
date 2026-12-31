"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import type { Tell } from "@/shared/lib";

import { browserApi, readableApiError } from "@/shared/lib/client";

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

/** One order of the member: its invoice, which is read when the card opens, paying it again and cancelling it. */
export function useOrderCard({ isOpen, onChanged, order, tell }: OrderCardOptions) {
  const orderId = order.id;
  const [detail, setDetail] = useState<null | OrderDetail>(null);
  const [error, setError] = useState<null | string>(null);
  const [reason, setReason] = useState("");
  // One key for every try, so a payment that is still open is found again and not made twice.
  const payment = useRef<{ paymentKey: string } | null>(null);

  /** The order as it is now, or null when it could not be read. */
  const read = useCallback(() => browserApi.orders.detail({ orderId }).then(
    (next) => {
      setDetail(next);
      setError(null);
      onChanged(summaryOf(next));

      return next;
    },
    (cause: unknown) => {
      setError(readableApiError(cause));

      return null;
    },
  ), [onChanged, orderId]);

  const isMissing = isOpen && detail === null && error === null;

  useEffect(() => {
    if (isMissing) void read();
  }, [isMissing, read]);

  // The payment may have been made at the gateway, so the order is read again on the way back.
  const { begin, end, isBusy, isPending, leaveFor } = usePaymentVisit(useCallback(() => void read(), [read]));

  /** Leads to the gateway, and stays pending on the way there. */
  async function pay() {
    if (!begin()) return;
    try {
      payment.current ??= { paymentKey: crypto.randomUUID() };
      leaveFor((await startPayment(browserApi, payment.current, orderId)).redirectUrl);
    } catch (cause) {
      const refused = isPaymentRefused(cause);

      // An order that cannot be paid any more shows its new status as soon as it is read again.
      if (refused) await read();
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
    void read().then(end);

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
    /** The invoice; null until it is read. */
    detail,
    /** Why the invoice could not be read. */
    error,
    /** The invoice, read first when it is not here yet. */
    ensureDetail: async () => detail ?? (await read()),
    /** A payment or a cancellation is on its way. */
    isPending,
    pay,
    refresh: async () => {
      await read();
    },
  };
}

export type OrderCard = ReturnType<typeof useOrderCard>;
