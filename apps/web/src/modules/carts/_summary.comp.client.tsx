"use client";

import { Button } from "@heroui/react";

import { Price } from "@/shared/ui";

import type { CartAmounts } from "./_savings.util";

export type CartSummaryProps = {
  amounts: CartAmounts;
  isChecking: boolean;
  onConfirm: () => void;
};

/** What the cart costs, and the way on. */
export function CartSummary({ amounts: { normal, payable, saved }, isChecking, onConfirm }: CartSummaryProps) {
  return (
    <aside className="h-fit space-y-4 rounded-3xl bg-default/60 p-6 lg:sticky lg:top-24 lg:col-span-4 lg:self-start">
      <h2 className="text-lg font-black text-foreground">خلاصه سبد خرید</h2>

      <div className="space-y-2.5 text-sm">
        <div className="flex justify-between text-muted">
          <span>قیمت کل کالاها</span>
          <Price amount={normal} />
        </div>
        {saved > 0 ? (
          <div className="flex justify-between font-bold text-primary">
            <span>سود شما از تخفیف‌ها</span>
            <Price amount={saved} prefix="-" />
          </div>
        ) : null}
        <div className="flex justify-between pt-2 text-sm text-foreground">
          <span className="font-bold">جمع نهایی</span>
          <Price amount={payable} className="font-semibold" />
        </div>
      </div>

      <Button
        className="h-11! min-h-11! w-full rounded-lg text-sm font-bold sm:min-h-12!"
        fullWidth
        isDisabled={isChecking}
        onPress={onConfirm}
        variant="primary"
      >
        {isChecking ? "در حال بررسی..." : "تأیید سبد خرید و ادامه"}
      </Button>
    </aside>
  );
}
