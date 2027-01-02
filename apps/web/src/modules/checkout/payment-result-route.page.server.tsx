import type { Metadata } from "next";

import { cookies } from "next/headers";
import Link from "next/link";
import { Suspense } from "react";

import { hasSessionCookie, parseOrderId } from "@/shared/lib";
import { clientEnv } from "@/shared/lib/server";
import { Breadcrumb, SectionHeading } from "@/shared/ui";

import { orderAddress } from "./_order-address.util";
import { PayAgain } from "./_pay-again.comp.client";
import { confirmPaymentResult, loadStoredPayment, type LoadStoredPayment } from "./_payment-confirmation.service.server";
import { PaymentResultSkeleton } from "./_payment-result.skeleton";
import { PurchaseEvent } from "./_purchase-event.comp.client";
import { paymentResultCopy, purchasedOrderId, readPaymentResult } from "./payment-result.util";

export const paymentResultRouteMetadata: Metadata = {
  robots: { follow: false, index: false },
  title: "نتیجه پرداخت",
};

type PaymentResultPageProps = {
  loadPayment?: LoadStoredPayment;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

/** Counts the purchase for a customer who can read the order; a visitor without a session would only get a refusal. */
async function SignedInPurchaseEvent({ orderId }: { orderId: number }) {
  return hasSessionCookie((await cookies()).getAll()) ? <PurchaseEvent orderId={orderId} /> : null;
}

/** The result itself; exported for tests, which render it without the Suspense shell. */
export async function PaymentResult({ loadPayment = loadStoredPayment, searchParams }: PaymentResultPageProps) {
  const { result, stored } = await confirmPaymentResult(readPaymentResult(await searchParams), loadPayment);
  const { badge, canRetry, description, title, tone } = paymentResultCopy(result, stored?.number ?? null);
  const countedOrderId = clientEnv.analytics === null ? null : purchasedOrderId(result);
  // Only an order that the shop knows can be opened.
  const orderId = stored === null ? null : parseOrderId(result.orderId ?? "");
  const unpaidOrderId = canRetry && stored?.canPay ? orderId : null;

  return (
    <div className="space-y-4 rounded-3xl bg-default/60 p-6 text-right" data-page-frame="">
      {countedOrderId === null ? null : (
        <Suspense fallback={null}>
          <SignedInPurchaseEvent orderId={countedOrderId} />
        </Suspense>
      )}
      <span
        className={`inline-block rounded-lg px-4 py-1.5 text-xs font-bold ${tone === "success" ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground"}`}
      >
        {badge}
      </span>
      <h2 className="text-xl font-black text-foreground">{title}</h2>
      {/* A failure interrupts as an alert; the other outcomes are a polite status. */}
      <p className="text-xs text-muted" role={tone === "danger" ? "alert" : "status"}>
        {description}
      </p>
      <div className="flex flex-wrap justify-start gap-3 pt-2">
        {unpaidOrderId === null ? null : <PayAgain orderId={unpaidOrderId} />}
        <Link
          className={`inline-flex h-11 items-center justify-center rounded-lg px-6 text-sm font-bold sm:h-auto sm:py-3 ${unpaidOrderId === null ? "bg-primary text-primary-foreground hover:bg-primary-hover" : "bg-background text-foreground hover:bg-default/30"}`}
          href={orderId === null || tone === "success" ? "/profile" : orderAddress(orderId)}
        >
          مشاهده در داشبورد
        </Link>
        <Link
          className="inline-flex h-11 items-center justify-center rounded-lg bg-background px-6 text-sm font-bold text-foreground hover:bg-default/30 sm:h-auto sm:py-3"
          href="/shop"
        >
          بازگشت به فروشگاه
        </Link>
      </div>
    </div>
  );
}

/** The result reads the redirect query, so it streams inside Suspense and the shell prerenders. */
export function PaymentResultRoutePage(props: PaymentResultPageProps) {
  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 pb-28 sm:px-6 md:pb-10">
      <Breadcrumb items={[{ href: "/", label: "خانه" }, { href: "/cart", label: "سبد خرید" }, { label: "تسویه‌حساب" }]} />
      <SectionHeading as="h1" title="تسویه‌حساب و ثبت نهایی سفارش" />
      <Suspense fallback={<PaymentResultSkeleton />}>
        <PaymentResult {...props} />
      </Suspense>
    </div>
  );
}
