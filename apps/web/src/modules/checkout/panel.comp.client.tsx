"use client";

import { Button } from "@heroui/react";
import { MapPointAdd } from "@solar-icons/react-perf/category/map/Linear";
import Link from "next/link";
import { useState } from "react";
import { match } from "ts-pattern";

import type { AddressPayload, DeliveryArea } from "@/modules/account/features";
import type { LegalLink } from "@/modules/content/features";

import { DeferredAddressFormDialog } from "@/modules/account/client";
import { CartSuggestions } from "@/modules/catalog";
import { SectionHeader } from "@/shared/ui";

import type { CheckoutState } from "./_state.types";

import { CheckoutAddressOptions } from "./_address-options.comp.client";
import { CheckoutItemsReview } from "./_items-review.comp";
import { CheckoutNoteField } from "./_note-field.comp.client";
import { CheckoutNotice } from "./_notice.comp";
import { CheckoutPaymentSummary } from "./_payment-summary.comp.client";
import { CheckoutShippingOptions } from "./_shipping-options.comp.client";
import { useCheckoutPanel } from "./panel.feature.client";

export function CheckoutPanel({
  deliveryArea,
  initial,
  legalLinks,
  mapKey,
}: {
  /** The cities of the address form; null lets the customer write any city. */
  deliveryArea: DeliveryArea | null;
  initial: CheckoutState;
  legalLinks: ReadonlyArray<LegalLink>;
  /** The key of the map in the browser; null hides the map from the address form. */
  mapKey: null | string;
}) {
  const [isFormOpen, setFormOpen] = useState(false);
  const { address, can, cart, discount, failure, isLoading, isPending, isPreviewPending, note, notice, pay, preview, reload, shipping, unpaidOrderId, waitingOrderId } =
    useCheckoutPanel(initial);

  if (isLoading)
    return (
      <div className="rounded-surface bg-surface-secondary h-96 motion-safe:animate-pulse" />
    );
  if (cart.items.length === 0 && waitingOrderId !== null)
    return (
      <CheckoutNotice
        actionHref={`/profile/orders/${waitingOrderId}`}
        actionLabel="دیدن سفارش"
        message="اگر هنوز پرداخت نکرده‌اید، از صفحهٔ سفارش پرداخت کنید."
        title="سفارش شما ثبت شده است"
      />
    );
  if (cart.items.length === 0)
    return (
      <CheckoutNotice
        actionHref="/shop"
        actionLabel="رفتن به فروشگاه"
        message="پیش از تسویه، محصول موردنظر را به سبد اضافه کنید."
        title="سبد خرید شما خالی است"
      />
    );
  // A failed preview carries no addresses, so it is explained before the missing-address notice.
  if (failure)
    return match(failure)
      .with({ kind: "conflict" }, ({ message }) => (
        <CheckoutNotice
          actionHref="/cart"
          actionLabel="بازگشت به سبد خرید"
          message={message}
          title="پیش‌نمایش سفارش آماده نشد"
        />
      ))
      .with({ kind: "failed" }, ({ message }) => (
        <CheckoutNotice
          actionLabel="تلاش دوباره"
          message={message}
          onAction={() => void reload()}
          title="پیش‌نمایش سفارش آماده نشد"
        />
      ))
      .exhaustive();
  async function saveAddress(payload: AddressPayload) {
    if (await address.add(payload)) setFormOpen(false);
  }

  return (
    <div className="grid items-start gap-6 lg:grid-cols-12">
      {/* min-w-0 and grid-cols-1 keep a long truncated item title from widening */}
      {/* the column; otherwise the two tracks stop filling the row. */}
      <div className="grid min-w-0 grid-cols-1 gap-4 lg:col-span-8">
        <section className="rounded-surface bg-surface-secondary p-5">
          <SectionHeader
            actions={shipping.isPickup ? undefined : (
              <Button isDisabled={!can.choose} onPress={() => setFormOpen(true)} size="sm" variant="primary">
                <MapPointAdd aria-hidden="true" className="size-4" />
                ثبت نشانی جدید
              </Button>
            )}
            title={shipping.isPickup ? "تحویل حضوری" : "نشانی تحویل"}
          />
          {shipping.isPickup ? (
            <p className="bg-surface rounded-card type-body text-muted mt-4 p-4">
              سفارش را خودتان از فروشگاه می‌گیرید و نشانی لازم نیست. وقتی آماده شد، به شماره حساب شما خبر می‌دهیم.
            </p>
          ) : address.options.length === 0 ? (
            <p className="bg-surface rounded-card type-body text-muted mt-4 p-4">
              هنوز نشانی‌ای ثبت نکرده‌اید. برای ادامه، یک نشانی تحویل ثبت کنید.
            </p>
          ) : (
            <>
              <CheckoutAddressOptions
                addresses={address.options}
                isDisabled={!can.choose}
                onChange={address.choose}
                value={address.id}
              />
              <Link
                className="type-label text-accent min-h-control-sm mt-2 inline-flex items-center"
                href="/profile/addresses"
              >
                ویرایش نشانی‌ها
              </Link>
            </>
          )}
        </section>

        {address.options.length === 0 && preview.availableShippingMethods.length === 0 ? null : (
          <section className="rounded-surface bg-surface-secondary p-5">
            <SectionHeader title="روش ارسال" />
            <CheckoutShippingOptions
              isDisabled={!can.choose}
              isUnreachable={shipping.isUnreachable}
              methods={preview.availableShippingMethods}
              needsPoint={shipping.needsPoint}
              onAddAddress={() => setFormOpen(true)}
              onChange={shipping.choose}
              value={shipping.id}
            />
          </section>
        )}

        <CheckoutNoteField isDisabled={!can.choose} note={note} />

        <CheckoutItemsReview cart={cart} isEditable={can.choose} />
      </div>

      <CheckoutPaymentSummary
        canChoose={can.choose}
        canPay={can.pay}
        discount={discount}
        isPending={isPending}
        isPreviewPending={isPreviewPending}
        legalLinks={legalLinks}
        message={notice}
        onPay={pay}
        preview={preview}
        shippingPaymentMode={shipping.selected?.paymentMode ?? null}
        unpaidOrderId={unpaidOrderId}
      />

      <div className="min-w-0 lg:col-span-12">
        <CartSuggestions />
      </div>

      <DeferredAddressFormDialog
        deliveryArea={deliveryArea}
        error={address.refusal}
        isOpen={isFormOpen}
        isPending={address.isSaving}
        mapKey={mapKey}
        onOpenChange={setFormOpen}
        onSubmit={saveAddress}
      />
    </div>
  );
}
