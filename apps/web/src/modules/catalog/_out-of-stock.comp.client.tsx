"use client";

import { LinkButton, StatusMessage } from "@/shared/ui";

import type { AwaitedProduct } from "./awaited.types";

import { BuyRow } from "./_buy-row.comp.client";
import { useWish } from "./_wish-button.comp.client";

type OutOfStockProps = {
  productId: AwaitedProduct["id"];
};

/**
 * The product has no variant on sale at all, so there is no selector and nothing to ask a back-in-stock SMS for. A
 * sold-out variant is another case: `PurchaseBox`. The wishlist stays, so the visitor can still keep the product.
 */
export function OutOfStock({ productId }: OutOfStockProps) {
  const { heart, message } = useWish(productId);

  return (
    <section aria-label="انتخاب مدل و خرید" className="bg-surface rounded-card p-3 sm:p-4">
      <div className="grid gap-3">
        <StatusMessage tone="warning">
          این کالا در حال حاضر موجود نیست.
        </StatusMessage>

        <BuyRow heart={heart} purchase={null} />
        {message}
        <LinkButton href="/shop" variant="secondary">
          مشاهده سایر محصولات
        </LinkButton>
      </div>
    </section>
  );
}
