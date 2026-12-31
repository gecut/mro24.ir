"use client";

import { cn } from "@heroui/styles";
import { CartLarge2, Shop } from "@solar-icons/react-perf/category/shopping/Linear";
import { Home2 } from "@solar-icons/react-perf/category/style/Linear";
import { UserRounded } from "@solar-icons/react-perf/category/users/Linear";
import Link from "next/link";
import { Suspense } from "react";

import { cartFocusReturnProps } from "@/modules/carts";

import { AccountLink } from "./_account-link.comp.client";
import { CartBar } from "./_cart-bar.comp.client";
import { CartCount } from "./_cart-count.comp.client";
import { formatCartLabel } from "./_cart-label.util";
import { useSiteChromeBottomNavigation } from "./bottom-navigation.feature.client";

const itemClassName =
  "rounded-soft type-label duration-fast flex h-14 flex-col items-center justify-center gap-1 text-ink-muted transition-colors select-none active:scale-[0.96] motion-reduce:active:scale-100 aria-[current=page]:bg-white/15 aria-[current=page]:text-white";

function BottomNavigationBar() {
  const { cartCount, place } = useSiteChromeBottomNavigation();
  const currentOf = (own: typeof place) => (place === own ? ("page" as const) : undefined);

  return (
    <>
      {/* The page never shows between the bar and the edge of the screen. */}
      <div
        aria-hidden="true"
        className="bg-background h-bottom-navigation-strip z-sticky-bar pointer-events-none fixed inset-x-0 bottom-0 lg:hidden"
      />
      <nav
        aria-label="ناوبری پایین"
        className="bottom-navigation-offset bg-ink-deep focus-on-accent rounded-card z-sticky-bar fixed inset-x-4 mx-auto max-w-xl p-1.5"
      >
        <CartBar place="navigation" />
        <div className="grid grid-cols-4 gap-1">
          <Link aria-current={currentOf("home")} className={itemClassName} href="/">
            <Home2 aria-hidden="true" className="size-5" />
            خانه
          </Link>
          <Link aria-current={currentOf("shop")} className={itemClassName} href="/shop">
            <Shop aria-hidden="true" className="size-5" />
            محصولات
          </Link>
          <Link
            aria-current={currentOf("cart")}
            aria-label={formatCartLabel(cartCount)}
            className={itemClassName}
            href="/cart"
            {...cartFocusReturnProps("trigger")}
          >
            <CartCount count={cartCount}>
              <CartLarge2 aria-hidden="true" className="size-5" />
            </CartCount>
            سبد خرید
          </Link>
          <AccountLink aria-current={currentOf("account")} className={cn(itemClassName)} href="/profile" reason="account">
            <UserRounded aria-hidden="true" className="size-5" />
            حساب من
          </AccountLink>
        </div>
      </nav>
    </>
  );
}

/**
 * The bars that follow the visitor: the black navigation of the phone with the row of the cart in it, and the green bar of
 * the cart on a wide screen. A page with a purchase bar of its own shows that one instead (globals.css). They need the
 * address of the page, which the shell of a route does not know, so they come right after it.
 */
export function BottomNavigation() {
  return (
    <Suspense fallback={null}>
      <div className="lg:hidden" data-bottom-navigation="">
        <BottomNavigationBar />
      </div>
      <CartBar place="floating" />
    </Suspense>
  );
}
