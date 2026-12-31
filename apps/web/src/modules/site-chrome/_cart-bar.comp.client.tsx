"use client";

import { cn } from "@heroui/styles";
import { AltArrowLeft } from "@solar-icons/react-perf/category/arrows/Linear";
import { CartLarge2 } from "@solar-icons/react-perf/category/shopping/Linear";
import Link from "next/link";
import { match } from "ts-pattern";

import { useCartBar } from "@/modules/carts/features";
import { formatNumber } from "@/shared/lib";
import { Money } from "@/shared/ui";

import { CartCount } from "./_cart-count.comp.client";

export type CartBarProps = {
  /** `navigation`: a row inside the black bar of the phone. `floating`: the green bar of a wide screen. */
  place: "floating" | "navigation";
};

const lookOf = (place: CartBarProps["place"]) =>
  match(place)
    .with("floating", () => ({
      action: "bg-background text-accent",
      icon: "bg-white/15",
      // flat-exception: floating layer.
      row: "z-sticky-bar shadow-overlay bg-accent text-accent-foreground focus-on-accent rounded-card fixed inset-x-0 bottom-5 mx-auto hidden w-full max-w-lg px-4 py-3 lg:flex",
    }))
    .with("navigation", () => ({
      action: "bg-accent text-accent-foreground",
      icon: "bg-accent/40",
      row: "rounded-soft text-ink-foreground mb-1.5 flex h-14.5 bg-white/10 ps-3.5 pe-2",
    }))
    .exhaustive();

/** What waits in the cart, its sum, and the way to it, on every page until the cart itself is on the page. */
export function CartBar({ place }: CartBarProps) {
  const { isShown, itemCount, subtotal } = useCartBar();
  const look = lookOf(place);

  if (!isShown) return null;

  return (
    <div className={cn("items-center justify-between gap-3", look.row)} data-cart-bar="">
      <div className="flex min-w-0 items-center gap-3.5">
        <CartCount className={cn("rounded-soft-sm size-9 shrink-0", look.icon)} count={itemCount}>
          <CartLarge2 aria-hidden="true" className="size-5" />
        </CartCount>
        <p className="grid min-w-0">
          <span className="type-caption truncate font-semibold">{formatNumber(itemCount)} کالا انتخاب شده</span>
          <span className="type-label truncate opacity-75">
            <Money amount={subtotal} />
          </span>
        </p>
      </div>
      <Link
        className={cn("type-caption rounded-soft inline-flex h-10 shrink-0 items-center gap-1 px-3 font-semibold", look.action)}
        href="/cart"
      >
        رفتن به سبد خرید
        <AltArrowLeft aria-hidden="true" className="size-4" />
      </Link>
    </div>
  );
}
