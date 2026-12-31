"use client";

import { useCallback, useRef, useState } from "react";

import { isPaymentRefused, startPayment, usePaymentVisit } from "@/modules/orders/features";
import { browserApi, readableApiError } from "@/shared/lib/client";

/** Pays a placed order whose payment did not succeed: the gateway opens again for the same order. */
export function usePayAgain(orderId: number) {
  const [error, setError] = useState<null | string>(null);
  // One key for every try, so a payment that is still open is found again and not made twice.
  const payment = useRef<{ paymentKey: string } | null>(null);
  const { begin, end, isPending, leaveFor } = usePaymentVisit(useCallback(() => setError(null), []));

  async function pay() {
    if (!begin()) return;
    setError(null);
    try {
      payment.current ??= { paymentKey: crypto.randomUUID() };
      leaveFor((await startPayment(browserApi, payment.current, orderId)).redirectUrl);
    } catch (cause) {
      setError(isPaymentRefused(cause) ? "اکنون نمی‌توان این سفارش را پرداخت کرد. وضعیت آن را در داشبورد ببینید." : readableApiError(cause));
      end();
    }
  }

  return { error, isPending, pay };
}
