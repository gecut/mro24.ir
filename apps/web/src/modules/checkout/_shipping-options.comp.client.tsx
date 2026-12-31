"use client";

import type { ComponentProps } from "react";

import { Button, RadioGroup } from "@heroui/react";
import { Shop } from "@solar-icons/react-perf/category/shopping/Linear";
import { Delivery } from "@solar-icons/react-perf/category/ui/Linear";
import { match } from "ts-pattern";

import { LinkButton, RadioTile, ShippingAmount, StatusMessage } from "@/shared/ui";

type ShippingPaymentMode = NonNullable<
  ComponentProps<typeof ShippingAmount>["paymentMode"]
>;

/** A shipping method as plain data. */
export type CheckoutShippingOption = {
  deliveryEstimate: string;
  description?: null | string;
  id: number | string;
  paymentMode: ShippingPaymentMode;
  /** Integer Toman. */
  price: number;
  /** `pickup` has another picture. */
  provider?: null | string;
  title: string;
};

export type CheckoutShippingOptionsProps = {
  /** The choice is made, for example because the order is already placed. */
  isDisabled?: boolean;
  /** No method brings the goods to the chosen address. */
  isUnreachable?: boolean;
  methods: ReadonlyArray<CheckoutShippingOption>;
  /** The address has no point on the map yet, so nobody knows if the courier reaches it. */
  needsPoint?: boolean;
  onAddAddress: () => void;
  onChange: (shippingMethodId: string) => void;
  value: string;
};

/**
 * One selectable tile per shipping method the preview offers. When no method brings the goods to the chosen address, a
 * warning says so and leads to another address; a pickup, if the shop has one, stays below it.
 */
export function CheckoutShippingOptions({
  isDisabled = false,
  isUnreachable = false,
  methods,
  needsPoint = false,
  onAddAddress,
  onChange,
  value,
}: CheckoutShippingOptionsProps) {
  const warning = isUnreachable || methods.length === 0 ? (
    <div className="mt-4 grid justify-items-start gap-3">
      <StatusMessage
        className="w-full"
        title={needsPoint ? "محل این نشانی روی نقشه مشخص نیست" : "به این نشانی ارسال نداریم"}
        tone="warning"
      >
        {needsPoint
          ? "هزینه پیک از محل نشانی حساب می‌شود. نشانی را ویرایش کنید و نقطه آن را روی نقشه بگذارید."
          : methods.length === 0
            ? "نشانی دیگری انتخاب کنید یا با پشتیبانی تماس بگیرید."
            : "نشانی دیگری انتخاب کنید یا سفارش را حضوری بگیرید."}
      </StatusMessage>
      {needsPoint ? <LinkButton href="/profile/addresses">ویرایش نشانی</LinkButton> : null}
      <Button isDisabled={isDisabled} onPress={onAddAddress} size="sm" variant="secondary">
        ثبت نشانی دیگر
      </Button>
    </div>
  ) : null;

  if (methods.length === 0) return warning;

  return (
    <>
    {warning}
    <RadioGroup
      aria-label="روش ارسال"
      className="tone-on-soft mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3"
      isDisabled={isDisabled}
      name="shipping"
      onChange={onChange}
      value={value}
    >
      {methods.map((method) => (
        <RadioTile
          key={String(method.id)}
          appearance="option"
          className="flex flex-col items-stretch justify-between gap-3 p-4"
          radius="card"
          value={String(method.id)}
        >
          <span>
            <span aria-hidden="true" className="bg-accent/10 text-accent rounded-soft mb-3 grid size-9 place-items-center">
              {method.provider === "pickup" ? <Shop className="size-4.5" /> : <Delivery className="size-4.5" />}
            </span>
            <strong className="block">{method.title}</strong>
            {method.description ? (
              <span className="type-caption text-muted mt-1 block">
                {method.description}
              </span>
            ) : null}
            <span className="type-caption text-muted mt-1 block">
              {method.deliveryEstimate}
            </span>
            {match(method.paymentMode)
              .with("pay-on-delivery", () => (
                <span className="type-caption text-accent mt-1 block">
                  پرداخت هزینه ارسال هنگام تحویل
                </span>
              ))
              .with("prepaid", () => null)
              .exhaustive()}
          </span>
          <span className="type-body text-accent shrink-0 font-semibold">
            <ShippingAmount
              amount={method.price}
              paymentMode={method.paymentMode}
            />
          </span>
        </RadioTile>
      ))}
    </RadioGroup>
    </>
  );
}
