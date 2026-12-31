import { match } from "ts-pattern";

import { Price } from "@/shared/ui";

import type { CheckoutShippingMethod } from "./_state.types";

/** What a way of sending costs, as the customer pays it. */
export function CheckoutShippingCost({ amount, paymentMode }: { amount: number; paymentMode: CheckoutShippingMethod["paymentMode"] }) {
  return match(paymentMode)
    .with("pay-on-delivery", () => "پرداخت هنگام تحویل")
    .with("prepaid", () => (amount === 0 ? "رایگان" : <Price amount={amount} />))
    .exhaustive();
}
