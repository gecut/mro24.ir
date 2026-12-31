"use client";

import { ArrowLeft } from "@solar-icons/react-perf/category/arrows/Linear";

import { cartFocusReturnProps } from "@/modules/carts";
import { formatNumber } from "@/shared/lib";
import { Money, StatusRegion, TextButton, useReturnedFocus } from "@/shared/ui";

import type { AwaitedProduct } from "./awaited.types";
import type { ProductPurchase } from "./product-purchase.feature.client";

import { BuyRow } from "./_buy-row.comp.client";
import { SaleEnd } from "./_sale-end.comp";
import { UnitPrice } from "./_unit-price.comp";
import { useWish } from "./_wish-button.comp.client";

export type PurchaseBoxProps = { productId: AwaitedProduct["id"]; purchase: ProductPurchase };

/** The white box at the end of the panel: what one piece costs, and buying it. */
export function PurchaseBox({ productId, purchase }: PurchaseBoxProps) {
  const { add, cart, isLowStock, isSoldOut, notice, prices, quantity } = purchase;
  const { heart, message } = useWish(productId);
  const place = useReturnedFocus<HTMLDivElement>(add.isPending || cart.isPending);

  return (
    <div ref={place} className="bg-surface rounded-card grid gap-3 p-3 outline-none sm:p-4" tabIndex={-1}>
      <div className="grid items-center gap-3 sm:grid-cols-[auto_minmax(0,20rem)] sm:justify-between">
        <dl>
          <UnitPrice {...prices.unit} />
        </dl>
        <BuyRow heart={heart} purchase={purchase} />
      </div>
      {prices.saleEnd === null ? null : <SaleEnd {...prices.saleEnd} />}
      {isLowStock && !isSoldOut ? (
        <p className="type-caption text-sale font-semibold">فقط {formatNumber(quantity.max)} عدد باقی مانده</p>
      ) : null}
      {cart.quantity > 0 && !isSoldOut ? (
        <p className="type-caption flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
          <span>
            جمع {formatNumber(cart.quantity)} عدد: <Money amount={prices.lineTotal} />
          </span>
          <TextButton
            className="text-accent inline-flex min-h-8 shrink-0 cursor-pointer items-center gap-1 font-semibold"
            onPress={cart.open}
            type="button"
            {...cartFocusReturnProps("replacement")}
          >
            مشاهده سبد خرید
            <ArrowLeft aria-hidden="true" className="size-4" />
          </TextButton>
        </p>
      ) : null}
      {/* The counter says that it worked; only what went wrong needs words. */}
      <StatusRegion message={notice?.tone === "danger" ? notice : null} />
      {message}
    </div>
  );
}
