import {
  type PaymentRejectionReason,
  paymentRejectionReasonSchema,
  type PaymentResultOutcome,
  paymentResultOutcomeSchema,
} from "@repo/contracts/cms";
import { match } from "ts-pattern";
import * as z from "zod";

import { parseOrderId } from "@/shared/lib";

type QueryValue = string | string[] | undefined;

const idSchema = z.string().regex(/^\d{1,12}$/).nullable().catch(null);

/** The parsed `/payment/result` redirect query; the API's `PaymentResult` is a different type. */
export type PaymentResultQuery = {
  orderId: null | string;
  outcome: PaymentResultOutcome;
  reason: null | PaymentRejectionReason;
};

export type PaymentResultCopy = {
  /** The outcome in two words, above the title. */
  badge: string;
  /** The same order may be paid again after this outcome. */
  canRetry: boolean;
  description: string;
  title: string;
  tone: "danger" | "success" | "warning";
};

const refundNotice = "مبلغ به‌صورت خودکار به حساب شما برمی‌گردد.";

const outcomeSchema = paymentResultOutcomeSchema.catch("error");

function first(value: QueryValue): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

/** The redirect query is untrusted input: anything unknown becomes `error` or `null`. */
export function readPaymentResult(query: Record<string, QueryValue>): PaymentResultQuery {
  const outcome = outcomeSchema.parse(first(query.outcome));
  const parsedReason = paymentRejectionReasonSchema.safeParse(first(query.reason));
  const reason = outcome === "rejected" && parsedReason.success ? parsedReason.data : null;

  return { orderId: idSchema.parse(first(query.orderId) ?? null), outcome, reason };
}

/**
 * The order that may count as a purchase, or null. An order that was already paid counts on the page of its own
 * payment. The address is untrusted: the server still has to say it is paid.
 */
export function purchasedOrderId({ orderId, outcome }: PaymentResultQuery): null | number {
  if (orderId === null) return null;

  return outcome === "succeeded" || outcome === "pending" ? parseOrderId(orderId) : null;
}

function rejectionSentence(reason: null | PaymentRejectionReason): string {
  return match(reason)
    .with("order-expired", () => "مهلت پرداخت این سفارش تمام شده بود.")
    .with("order-cancelled", () => "این سفارش لغو شده بود.")
    .with("order-already-paid", () => "این سفارش قبلاً پرداخت شده است.")
    .with("amount-mismatch", () => "مبلغ پرداخت با مبلغ سفارش یکسان نبود.")
    .with("session-expired", null, () => "نشست پرداخت منقضی شده بود.")
    .exhaustive();
}

/** `orderNumber`: null when the shop could not say which order it is. */
export function paymentResultCopy(result: PaymentResultQuery, orderNumber: null | string): PaymentResultCopy {
  return match<PaymentResultOutcome, PaymentResultCopy>(result.outcome)
    .with("succeeded", () => ({
      badge: "سفارش ثبت شد",
      canRetry: false,
      description: "سفارش شما به بخش «سفارشات انجام شده» در داشبورد کاربری اضافه شد.",
      title: orderNumber === null ? "سفارش شما با موفقیت ثبت گردید" : `سفارش شما با شماره ${orderNumber} با موفقیت ثبت گردید`,
      tone: "success",
    }))
    .with("cancelled", () => ({
      badge: "پرداخت ناموفق",
      canRetry: true,
      description: "پرداخت لغو شد یا در درگاه کامل نشد. از داشبورد هم می‌توانید دوباره تلاش کنید.",
      title: "پرداخت انجام نشد",
      tone: "danger",
    }))
    .with("failed", () => ({
      badge: "پرداخت ناموفق",
      canRetry: true,
      description: "درگاه پرداخت این تراکنش را تأیید نکرد. از داشبورد هم می‌توانید دوباره تلاش کنید.",
      title: "پرداخت تأیید نشد",
      tone: "danger",
    }))
    .with("pending", () => ({
      badge: "در حال بررسی",
      canRetry: false,
      description: "نتیجه تا چند دقیقه دیگر در داشبورد دیده می‌شود. لطفاً دوباره پرداخت نکنید.",
      title: "پرداخت در حال بررسی است",
      tone: "warning",
    }))
    .with("rejected", () => ({
      badge: "پرداخت ناموفق",
      canRetry: true,
      description: `${rejectionSentence(result.reason)} ${refundNotice}`,
      title: "پرداخت ثبت نشد",
      tone: "danger",
    }))
    .with("error", () => ({
      badge: "نتیجه نامشخص",
      canRetry: false,
      description: `اگر مبلغی از حساب شما کم شده و سفارش پرداخت‌شده نیست، ${refundNotice}`,
      title: "نتیجه پرداخت مشخص نشد",
      tone: "warning",
    }))
    .exhaustive();
}
