"use client";

import { Shop } from "@solar-icons/react-perf/category/shopping/Linear";
import { Delivery } from "@solar-icons/react-perf/category/ui/Linear";

import type { CheckoutShippingMethod } from "./_state.types";

import { CheckoutShippingCost } from "./_shipping-cost.comp";

export type CheckoutShippingOptionsProps = {
  isDisabled: boolean;
  methods: ReadonlyArray<CheckoutShippingMethod>;
  onChange: (shippingMethodId: string) => void;
  /** Why no method brings the goods to the address; a pickup may still stand below it. */
  problem: null | string;
  value: string;
};

/** A card for each way of sending that the shop offers for the address. */
export function CheckoutShippingOptions({ isDisabled, methods, onChange, problem, value }: CheckoutShippingOptionsProps) {
  return (
    <section className="space-y-3 rounded-3xl bg-default/60 p-5">
      <h2 className="text-base font-extrabold text-foreground">انتخاب روش ارسال</h2>
      {problem === null ? null : (
        <p className="rounded-[16px] bg-background p-4 text-xs text-muted" role="status">
          {problem}
        </p>
      )}
      {methods.length === 0 ? null : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {methods.map((method) => {
            const isSelected = String(method.id) === value;

            return (
              <button
                key={method.id}
                aria-pressed={isSelected}
                className={`flex flex-col justify-between gap-3 rounded-[16px] p-4 text-right transition-colors ${
                  isSelected ? "bg-secondary text-secondary-foreground" : "bg-background text-foreground hover:bg-default/30"
                }`}
                disabled={isDisabled}
                onClick={() => onChange(String(method.id))}
                type="button"
              >
                <span className="block space-y-2">
                  <span
                    className={`inline-flex size-9 items-center justify-center rounded-lg ${
                      isSelected ? "bg-white/12 text-secondary-foreground" : "bg-primary/10 text-primary"
                    }`}
                  >
                    {method.provider === "pickup" ? <Shop size={18} /> : <Delivery size={18} />}
                  </span>
                  <span className="block space-y-1">
                    <span className="block text-xs font-extrabold">{method.title}</span>
                    <span className={`block text-[11px] ${isSelected ? "text-surface-tertiary" : "text-muted"}`}>
                      {[method.description, method.deliveryEstimate].filter(Boolean).join(" — ")}
                    </span>
                  </span>
                </span>
                <span className={`block text-xs font-black ${isSelected ? "text-secondary-foreground" : "text-primary"}`}>
                  <CheckoutShippingCost amount={method.price} paymentMode={method.paymentMode} />
                </span>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
