"use client";

import { Button, Input } from "@heroui/react";

import { formatNumber } from "@/shared/lib";
import { Price } from "@/shared/ui";

import type { CheckoutPreview } from "./_state.types";
import type { CheckoutPanelFeature } from "./panel.feature.client";

import { CheckoutMessage } from "./_message.comp.client";
import { CheckoutShippingCost } from "./_shipping-cost.comp";

export type CheckoutSummaryProps = Pick<
  CheckoutPanelFeature,
  "can" | "cart" | "discount" | "isChecking" | "isPending" | "isPreviewPending" | "notice" | "pay" | "shipping" | "step" | "unpaidOrderId"
> & { preview: CheckoutPreview };

/** The goods, the discount code, the amounts and the way on of the step. */
export function CheckoutSummary({
  can,
  cart,
  discount,
  isChecking,
  isPending,
  isPreviewPending,
  notice,
  pay,
  preview,
  shipping,
  step,
  unpaidOrderId,
}: CheckoutSummaryProps) {
  return (
    <aside className="h-fit space-y-5 rounded-3xl bg-default/60 p-6 lg:sticky lg:top-24 lg:col-span-4 lg:max-h-[calc(100dvh-7rem)] lg:self-start lg:overflow-y-auto">
      <h2 className="text-lg font-black text-foreground">خلاصه سفارش</h2>

      <div className="space-y-2 text-xs">
        {cart.items.map(({ id, lineTotal, product, quantity, variant }) => (
          <div key={id} className="flex items-center justify-between rounded-lg bg-background px-3 py-2">
            <span className="font-bold text-foreground">
              {[`${product.title} (${variant.title})`, "×", formatNumber(quantity)].join(" ")}
            </span>
            <span className="font-semibold text-foreground">
              <Price amount={lineTotal} />
            </span>
          </div>
        ))}
      </div>

      <form
        className="flex gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          void discount.submit();
        }}
      >
        <Input
          aria-label="کد تخفیف"
          className="w-full rounded-lg bg-background px-4 text-xs text-foreground"
          disabled={!can.choose}
          onChange={(event) => discount.setInput(event.target.value)}
          placeholder="کد تخفیف"
          value={discount.input}
          variant="secondary"
        />
        <Button className="shrink-0 rounded-lg px-4 text-xs font-bold" isDisabled={!discount.canSubmit} type="submit" variant="danger">
          اعمال
        </Button>
      </form>

      <div aria-busy={isPreviewPending} className="space-y-2 text-sm">
        <div className="flex justify-between text-muted">
          <span>جمع کالاها</span>
          <Price amount={preview.subtotal} />
        </div>
        <div className="flex justify-between text-muted">
          <span>هزینه ارسال</span>
          <span>
            {shipping.selected === undefined ? (
              "—"
            ) : (
              <CheckoutShippingCost amount={preview.shippingAmount} paymentMode={shipping.selected.paymentMode} />
            )}
          </span>
        </div>
        {preview.discountAmount > 0 ? (
          <div className="flex justify-between font-bold text-primary">
            <span>تخفیف</span>
            <Price amount={preview.discountAmount} prefix="- " />
          </div>
        ) : null}
        {/* Without this row the amounts above would not add up. */}
        {preview.taxAmount > 0 && !preview.taxIncludedInPrices ? (
          <div className="flex justify-between text-muted">
            <span>مالیات بر ارزش افزوده</span>
            <Price amount={preview.taxAmount} />
          </div>
        ) : null}
        <div className="flex justify-between pt-2 text-sm text-foreground">
          <span className="font-bold">مبلغ نهایی</span>
          <span className="font-semibold">
            <Price amount={preview.finalAmount} />
          </span>
        </div>
      </div>

      <CheckoutMessage message={notice} unpaidOrderId={unpaidOrderId} />

      {step.now === "details" ? (
        <Button
          className="rounded-lg py-3 text-sm font-bold"
          fullWidth
          isPending={isChecking}
          onPress={() => void step.proceed()}
          variant="primary"
        >
          {isChecking ? "در حال بررسی نشست کاربری..." : "ادامه به مرحله پرداخت"}
        </Button>
      ) : (
        <Button
          className="rounded-lg py-3 text-sm font-bold"
          fullWidth
          isDisabled={!can.pay}
          isPending={isChecking || isPending}
          onPress={() => void pay()}
          variant="primary"
        >
          {isChecking ? "در حال بررسی اعتبار نشست..." : isPending ? "در حال ثبت سفارش..." : "پرداخت و ثبت سفارش"}
        </Button>
      )}
    </aside>
  );
}
