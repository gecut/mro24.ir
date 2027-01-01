"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";

import { CartBar } from "./_cart-bar.comp.client";
import { isCurrentPage } from "./_is-current-page.util";
import { MainNavigationIcon } from "./_main-navigation-icon.comp";
import { mainNavigation } from "./_main-navigation.constants";

function BottomNavigationBar() {
  const pathname = usePathname() as null | string;
  const activeIndex = mainNavigation.findIndex(({ href }) => isCurrentPage(pathname, href));

  return (
    <>
      {/* The page never shows between the bar and the edge of the screen. */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 bottom-0 z-30 h-[calc(1.5rem+env(safe-area-inset-bottom,0px))] bg-white md:hidden"
      />

      <nav
        aria-label="ناوبری پایین موبایل"
        className="fixed inset-x-0 bottom-[calc(1rem+env(safe-area-inset-bottom,0px))] z-40 mx-auto w-[calc(100%-32px)] max-w-xl rounded-2xl border-0 bg-black p-1.5 shadow-none backdrop-blur-xl md:hidden"
      >
        <CartBar />

        <div className="relative grid h-14 grid-cols-4 items-center gap-1">
          {/* One pill for all links: it slides from the page before to the page that opens. */}
          {activeIndex >= 0 ? (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 start-0 w-[calc((100%-0.75rem)/4)] rounded-xl bg-white/12 transition-transform duration-500 ease-[cubic-bezier(0.34,1.4,0.64,1)]"
              style={{ transform: `translateX(calc(${-activeIndex} * (100% + 0.25rem)))` }}
            />
          ) : null}
          {mainNavigation.map(({ href, label }, index) => {
            const isActive = index === activeIndex;

            return (
              <Link
                key={href}
                aria-current={isActive ? "page" : undefined}
                className={`relative flex h-full w-full touch-manipulation flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-bold transition duration-200 active:scale-95 ${
                  isActive ? "text-white [&_svg]:stroke-[2.2]" : "text-white/60 [&_svg]:stroke-2"
                }`}
                href={href}
              >
                <span aria-hidden="true" className="relative z-10 shrink-0">
                  <MainNavigationIcon href={href} />
                </span>
                <span className="relative z-10 truncate leading-none">{label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}

/**
 * The black navigation of the phone with the row of the cart in it. It needs the address of the page, which the shell of a
 * route does not know, so it comes right after it.
 */
export function BottomNavigation() {
  return (
    <Suspense fallback={null}>
      <BottomNavigationBar />
    </Suspense>
  );
}
