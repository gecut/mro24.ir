"use client";

import { Shop } from "@solar-icons/react-perf/category/shopping/Linear";

import { formatNumber } from "@/shared/lib";
import { QuantityStepper, SubmitButton } from "@/shared/ui";

import type { ProductPurchase } from "./product-purchase.feature.client";

import { type useWish, WishButton } from "./_wish-button.comp.client";

export type BuyRowProps = {
  heart: ReturnType<typeof useWish>["heart"];
  /** Null when nothing of the product is on sale. */
  purchase: null | ProductPurchase;
};

/** The add button, or the counter in its place, and the heart beside it. With nothing to buy the heart stays, with its words. */
export function BuyRow({ heart, purchase }: BuyRowProps) {
  const isSoldOut = purchase === null || purchase.isSoldOut;

  return (
    <div className="flex min-w-0 items-stretch gap-2">
      {isSoldOut ? null : purchase.cart.quantity > 0 ? (
        <QuantityStepper
          className="flex-1"
          isPending={purchase.cart.isPending}
          label="تعداد در سبد خرید"
          max={purchase.quantity.max}
          onChange={(next) => void purchase.quantity.change(next)}
          onRemove={() => void purchase.cart.remove()}
          value={purchase.quantity.value}
        />
      ) : (
        <SubmitButton
          className="min-h-control flex-1"
          isPending={purchase.add.isPending}
          onPress={() => void purchase.add.run()}
          pendingLabel="در حال افزودن…"
          type="button"
        >
          <Shop aria-hidden="true" className="size-5 shrink-0" />
          {/* A quantity price can choose more than one piece before the first press. */}
          <span>{purchase.quantity.value > 1 ? `افزودن ${formatNumber(purchase.quantity.value)} عدد به سبد خرید` : "افزودن به سبد خرید"}</span>
        </SubmitButton>
      )}
      <WishButton hasLabel={isSoldOut} heart={heart} />
    </div>
  );
}
