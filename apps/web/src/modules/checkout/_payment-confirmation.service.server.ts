import "server-only";
import { unstable_rethrow } from "next/navigation";

import { loadOrder } from "@/modules/orders/server";
import { parseOrderId } from "@/shared/lib";
import { getSession, logWebWarn } from "@/shared/lib/server";

import type { PaymentResultQuery } from "./payment-result.util";

/** What the shop itself says about the order of a payment. */
export type StoredPayment = { canPay: boolean; number: string; paid: boolean };

export type LoadStoredPayment = (orderId: null | string) => Promise<null | StoredPayment>;

export type ConfirmedPayment = {
  result: PaymentResultQuery;
  /** Null when the shop knows no such order of this customer, or could not be asked. */
  stored: null | StoredPayment;
};

/** The payment of an order of the signed-in customer; `null` when signed out, or when the customer has no such order. */
export async function loadStoredPayment(orderId: null | string): Promise<null | StoredPayment> {
  const id = parseOrderId(orderId ?? "");

  if (id === null || (await getSession()) === null) return null;
  const order = await loadOrder(id);

  return order && { canPay: order.availableActions.includes("pay"), number: order.number, paid: order.paidAt !== null };
}

/** The outcome that the page may show for what the shop has stored. */
function confirmedOutcome({ outcome }: PaymentResultQuery, stored: null | StoredPayment): PaymentResultQuery["outcome"] {
  if (outcome === "succeeded") return stored === null ? "error" : stored.paid ? "succeeded" : "pending";

  // Another payment of the same order went through.
  return stored?.paid && (outcome === "cancelled" || outcome === "failed") ? "succeeded" : outcome;
}

/**
 * Anybody can write `outcome=succeeded` in the address, so a success is shown only when the shop has the money booked.
 * An order that is not paid, or that cannot be read now, is `pending`: that copy asks the customer not to pay again.
 */
export async function confirmPaymentResult(result: PaymentResultQuery, load: LoadStoredPayment): Promise<ConfirmedPayment> {
  const startedAt = performance.now();

  try {
    const stored = await load(result.orderId);

    return { result: { ...result, outcome: confirmedOutcome(result, stored) }, stored };
  } catch (error) {
    unstable_rethrow(error);
    logWebWarn(
      {
        component: "checkout",
        durationMs: Math.round(performance.now() - startedAt),
        event: "payment.result_confirmation.failed",
      },
      error,
      "Payment result not confirmed; a success is rendered as pending",
    );

    return { result: { ...result, outcome: result.outcome === "succeeded" ? "pending" : result.outcome }, stored: null };
  }
}
