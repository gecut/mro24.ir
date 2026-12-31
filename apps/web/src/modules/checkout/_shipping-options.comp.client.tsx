"use client";

import type { ComponentProps } from "react";

import { RadioGroup } from "@heroui/react";
import { Delivery } from "@solar-icons/react-perf/category/ui/Linear";
import { match } from "ts-pattern";

import { RadioTile, ShippingAmount, StatusMessage } from "@/shared/ui";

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
  title: string;
};

export type CheckoutShippingOptionsProps = {
  /** The choice is made, for example because the order is already placed. */
  isDisabled?: boolean;
  methods: ReadonlyArray<CheckoutShippingOption>;
  onChange: (shippingMethodId: string) => void;
  value: string;
};

/**
 * One selectable tile per shipping method the preview offers. No method serves
 * the chosen address: a warning takes the tiles' place, and the address picker
 * above stays usable so the customer can choose another address.
 */
export function CheckoutShippingOptions({
  isDisabled = false,
  methods,
  onChange,
  value,
}: CheckoutShippingOptionsProps) {
  if (methods.length === 0)
    return (
      <StatusMessage
        className="mt-5"
        title="روش ارسال فعالی وجود ندارد"
        tone="warning"
      >
        برای این نشانی روش ارسالی در دسترس نیست. نشانی دیگری انتخاب کنید یا با
        پشتیبانی تماس بگیرید.
      </StatusMessage>
    );

  return (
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
              <Delivery className="size-4.5" />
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
  );
}
