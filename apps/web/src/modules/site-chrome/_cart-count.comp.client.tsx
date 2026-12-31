"use client";

import type { ReactNode } from "react";

import { cn } from "@heroui/styles";

import { formatNumber } from "@/shared/lib";

import { useCartBump } from "./_cart-bump.hook.client";

export type CartCountProps = {
  className?: string;
  count: number;
  /** The icon of the cart. */
  children: ReactNode;
};

/** The icon of the cart with the red count at its corner. The count is decoration: the link or button around it says it. */
export function CartCount({ children, className, count }: CartCountProps) {
  const { countRef, iconRef } = useCartBump(count);

  return (
    <span ref={iconRef} className={cn("relative grid place-items-center", className)}>
      {children}
      {count > 0 ? (
        <span
          ref={countRef}
          aria-hidden="true"
          className="tone-sale type-label pointer-events-none absolute -inset-e-2.5 -top-2.5 grid h-5 min-w-5 place-items-center rounded-full px-1 leading-none tabular-nums"
        >
          {formatNumber(count)}
        </span>
      ) : null}
    </span>
  );
}
