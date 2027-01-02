"use client";

import { Button } from "@heroui/react";
import Link from "next/link";
import { useState } from "react";
import { match } from "ts-pattern";

import { AddressSheet } from "@/modules/account/client";
import { CartEmptyState } from "@/modules/carts";
import { showToast } from "@/shared/ui";

import type { CheckoutState } from "./_state.types";

import { CheckoutDetailsStep } from "./_details-step.comp.client";
import { CheckoutNotice } from "./_notice.comp";
import { orderAddress } from "./_order-address.util";
import { CheckoutPageSkeleton } from "./_page.skeleton";
import { CheckoutPaymentStep } from "./_payment-step.comp.client";
import { CheckoutSummary } from "./_summary.comp.client";
import { type CheckoutCustomer, useCheckoutPanel } from "./panel.feature.client";

export type CheckoutPanelProps = {
  customer: CheckoutCustomer;
  initial: CheckoutState;
  /** Null leaves the map out of the sheet for a new address. */
  mapKey: null | string;
};

const wayOn =
  "inline-flex h-11 items-center justify-center rounded-lg bg-primary px-6 text-sm font-bold text-primary-foreground transition-colors hover:bg-primary-hover sm:h-auto sm:py-3";

/** The checkout: one of its two steps beside the summary, or why there is nothing to pay. */
export function CheckoutPanel({ customer, initial, mapKey }: CheckoutPanelProps) {
  const [isSheetOpen, setSheetOpen] = useState(false);
  const checkout = useCheckoutPanel({ customer, initial, tell: showToast });
  const { address, can, cart, failure, preview, step, waitingOrderId } = checkout;
  const addAddress = () => setSheetOpen(true);

  if (checkout.isLoading) return <CheckoutPageSkeleton atOnce />;
  if (cart.items.length === 0) {
    return waitingOrderId === null ? (
      <CartEmptyState />
    ) : (
      <CheckoutNotice message="اگر هنوز پرداخت نکرده‌اید، از داشبورد پرداخت کنید." title="سفارش شما ثبت شده است">
        <Link className={wayOn} href={orderAddress(waitingOrderId)}>
          مشاهده در داشبورد
        </Link>
      </CheckoutNotice>
    );
  }
  if (failure) {
    return (
      <CheckoutNotice message={failure.message} title="مبلغ سفارش حساب نشد">
        {match(failure.kind)
          .with("conflict", () => (
            <Link className={wayOn} href="/cart">
              بازگشت به سبد خرید
            </Link>
          ))
          .with("failed", () => (
            <Button className="rounded-lg px-6 text-sm font-bold" onPress={() => void checkout.reload()} variant="primary">
              تلاش دوباره
            </Button>
          ))
          .exhaustive()}
      </CheckoutNotice>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12" data-page-frame="">
      <div className="space-y-6 lg:col-span-8">
        {match(step.now)
          .with("details", () => (
            <CheckoutDetailsStep
              address={address}
              canChoose={can.choose}
              methods={preview.availableShippingMethods}
              note={checkout.note}
              onAddAddress={addAddress}
              recipient={checkout.recipient}
              shipping={checkout.shipping}
            />
          ))
          .with("payment", () => (
            <CheckoutPaymentStep
              address={address}
              canChoose={can.choose}
              onAddAddress={addAddress}
              recipient={checkout.recipient}
              shipping={checkout.shipping}
              step={step}
            />
          ))
          .exhaustive()}
      </div>

      <CheckoutSummary
        can={can}
        cart={cart}
        discount={checkout.discount}
        isChecking={checkout.isChecking}
        isPending={checkout.isPending}
        isPreviewPending={checkout.isPreviewPending}
        notice={checkout.notice}
        pay={checkout.pay}
        preview={preview}
        shipping={checkout.shipping}
        step={step}
        unpaidOrderId={checkout.unpaidOrderId}
      />

      <AddressSheet isOpen={isSheetOpen} mapKey={mapKey} onOpenChange={setSheetOpen} onSaved={address.take} place="checkout" />
    </div>
  );
}
