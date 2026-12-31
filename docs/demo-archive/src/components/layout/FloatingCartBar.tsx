"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { AltArrowLeftIcon, CartLarge2Icon } from "@solar-icons/react/linear";
import { Price } from "@/components/ui/Price";
import { useStore } from "@/hooks/useStore";
import { formatNumber } from "@/lib/format";

const HIDDEN_PATHS = ["/cart", "/checkout"];

export function useFloatingCartState() {
  const pathname = usePathname();
  const { cartItems, cartCount, cartSubtotal } = useStore();

  const totalCartQuantity = cartItems.reduce(
    (sum, item) => sum + item.quantity,
    0,
  );
  const isHiddenRoute = HIDDEN_PATHS.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  );

  return {
    cartCount,
    cartSubtotal,
    totalCartQuantity,
    isVisible: cartCount > 0 && !isHiddenRoute,
  };
}

interface CartBarContentProps {
  cartCount: number;
  cartSubtotal: number;
  totalCartQuantity: number;
  isVisible: boolean;
  tone?: "accent" | "dark";
}

export function CartBarContent({
  cartCount,
  cartSubtotal,
  totalCartQuantity,
  isVisible,
  tone = "accent",
}: CartBarContentProps) {
  const prevCartQuantityRef = useRef(totalCartQuantity);
  const iconBoxRef = useRef<HTMLSpanElement>(null);
  const badgeRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const prevQuantity = prevCartQuantityRef.current;
    prevCartQuantityRef.current = totalCartQuantity;

    if (totalCartQuantity <= prevQuantity || !isVisible) return;
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    const iconEl = iconBoxRef.current;
    if (iconEl) {
      iconEl.getAnimations().forEach((animation) => animation.cancel());
      iconEl.animate(
        [
          { transform: "translateX(0) rotate(0deg) scale(1)" },
          {
            transform: "translateX(-3px) rotate(-8deg) scale(1.08)",
            offset: 0.18,
          },
          {
            transform: "translateX(3px) rotate(8deg) scale(1.08)",
            offset: 0.38,
          },
          {
            transform: "translateX(-2px) rotate(-5deg) scale(1.04)",
            offset: 0.6,
          },
          {
            transform: "translateX(2px) rotate(3deg) scale(1.02)",
            offset: 0.8,
          },
          { transform: "translateX(0) rotate(0deg) scale(1)" },
        ],
        {
          duration: 440,
          easing: "cubic-bezier(0.36, 0.07, 0.19, 0.97)",
        },
      );
    }

    const badgeEl = badgeRef.current;
    if (badgeEl) {
      badgeEl.getAnimations().forEach((animation) => animation.cancel());
      badgeEl.animate(
        [
          { transform: "scale(1)" },
          { transform: "scale(1.28)", offset: 0.35 },
          { transform: "scale(0.94)", offset: 0.72 },
          { transform: "scale(1)" },
        ],
        {
          duration: 340,
          easing: "cubic-bezier(0.22, 1, 0.36, 1)",
        },
      );
    }
  }, [totalCartQuantity, isVisible]);

  const isDark = tone === "dark";

  return (
    <div
      className={`flex items-center justify-between gap-2.5 ${
        isDark
          ? "rounded-xl bg-white/10 px-2.5 pb-2 pt-2.5 text-white"
          : "rounded-2xl bg-accent px-4 py-3 text-primary-foreground"
      }`}
    >
      <Link
        href="/cart"
        aria-label={`مشاهده سبد خرید (${formatNumber(cartCount)} کالا)`}
        className="flex min-w-0 flex-1 items-center gap-2.5 transition-opacity hover:opacity-90"
      >
        <span
          ref={iconBoxRef}
          className={`relative flex size-9 shrink-0 items-center justify-center sm:size-10 ${
            isDark
              ? "rounded-[8px] bg-primary/25 text-white"
              : "rounded-lg bg-white/15 text-primary-foreground"
          }`}
        >
          <CartLarge2Icon size={19} />
          <span
            ref={badgeRef}
            className="pointer-events-none absolute -left-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-black leading-none text-white"
          >
            {formatNumber(cartCount)}
          </span>
        </span>

        <div className="min-w-0 leading-tight">
          <p className="truncate text-xs font-black sm:text-sm">
            {formatNumber(cartCount)} کالا انتخاب شده
          </p>
          <p
            className={`mt-0.5 truncate text-[11px] font-medium tabular-nums ${
              isDark ? "text-white/75" : "text-primary-foreground/85"
            }`}
          >
            <Price amount={cartSubtotal} />
          </p>
        </div>
      </Link>

      <Link
        href="/cart"
        className={`inline-flex min-h-9 shrink-0 items-center justify-center gap-1.5 px-3 py-2 text-xs font-black transition-colors sm:min-h-10 sm:px-4 sm:text-sm ${
          isDark
            ? "rounded-[8px] bg-primary text-primary-foreground hover:bg-primary/90"
            : "rounded-lg bg-background text-primary hover:bg-surface"
        }`}
      >
        <span>رفتن به سبد خرید</span>
        <AltArrowLeftIcon size={14} />
      </Link>
    </div>
  );
}

export function FloatingCartBar() {
  const { cartCount, cartSubtotal, totalCartQuantity, isVisible } =
    useFloatingCartState();

  return (
    <AnimatePresence>
      {isVisible ? (
        <motion.div
          key="floating-cart-bar"
          initial={{ opacity: 0, y: 24, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 24, scale: 0.96 }}
          transition={{ type: "spring", stiffness: 380, damping: 28 }}
          className="fixed inset-x-0 bottom-5 z-40 mx-auto hidden w-[calc(100%-32px)] max-w-lg md:block"
        >
          <CartBarContent
            cartCount={cartCount}
            cartSubtotal={cartSubtotal}
            totalCartQuantity={totalCartQuantity}
            isVisible={isVisible}
            tone="accent"
          />
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
