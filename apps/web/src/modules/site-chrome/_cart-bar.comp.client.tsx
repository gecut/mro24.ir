"use client";

import { AltArrowLeft } from "@solar-icons/react-perf/category/arrows/Linear";
import { CartLarge2 } from "@solar-icons/react-perf/category/shopping/Linear";
import Link from "next/link";

import { useCartBar } from "@/modules/carts/features";
import { formatNumber } from "@/shared/lib";
import { Price } from "@/shared/ui";

import { useCartBump } from "./_cart-bump.hook.client";
import { formatCartLabel } from "./_cart-label.util";

/** The row of the cart in the black bar of the phone. It opens when something waits in the cart, except on the pages of the cart itself. */
export function CartBar() {
  const { isShown, itemCount, subtotal } = useCartBar();
  const { countRef, iconRef } = useCartBump<HTMLSpanElement>(itemCount);

  return (
    <div
      aria-hidden={!isShown}
      className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out ${isShown ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}
      inert={!isShown}
    >
      <div className="overflow-hidden">
        <div className="pb-1.5">
          <div className="flex items-center justify-between gap-2.5 rounded-xl bg-white/10 px-2.5 pb-2 pt-2.5 text-white">
            <Link
              aria-label={formatCartLabel(itemCount)}
              className="flex min-w-0 flex-1 items-center gap-2.5 transition-opacity hover:opacity-90"
              href="/cart"
            >
              <span
                ref={iconRef}
                className="relative flex size-9 shrink-0 items-center justify-center rounded-[8px] bg-primary/25 text-white sm:size-10"
              >
                <CartLarge2 size={19} />
                <span
                  ref={countRef}
                  className="pointer-events-none absolute -inset-e-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-black leading-none text-white"
                >
                  {formatNumber(itemCount)}
                </span>
              </span>

              <div className="min-w-0 leading-tight">
                <p className="truncate text-xs font-black sm:text-sm">{formatNumber(itemCount)} کالا انتخاب شده</p>
                <p className="mt-0.5 truncate text-[11px] font-medium text-white/75 tabular-nums">
                  <Price amount={subtotal} />
                </p>
              </div>
            </Link>

            <Link
              className="inline-flex min-h-9 shrink-0 items-center justify-center gap-1.5 rounded-[8px] bg-primary px-3 py-2 text-xs font-black text-primary-foreground transition-colors hover:bg-primary/90 sm:min-h-10 sm:px-4 sm:text-sm"
              href="/cart"
            >
              <span>رفتن به سبد خرید</span>
              <AltArrowLeft size={14} />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
