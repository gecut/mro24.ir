"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  CartBarContent,
  useFloatingCartState,
} from "@/components/layout/FloatingCartBar";

export interface FloatingBottomNavItem {
  href: string;
  label: string;
  icon: ReactNode;
}

interface FloatingBottomNavProps {
  items: FloatingBottomNavItem[];
}

export function FloatingBottomNav({ items }: FloatingBottomNavProps) {
  const pathname = usePathname();
  const { cartCount, cartSubtotal, totalCartQuantity, isVisible } =
    useFloatingCartState();

  const activeHref = items.find((item) =>
    item.href === "/"
      ? pathname === "/"
      : pathname === item.href || pathname.startsWith(`${item.href}/`),
  )?.href;

  return (
    <>
      {/* لایه سفید ثابت فقط زیر فاصله پایین منو تا محتوای صفحه از زیر آن دیده نشود */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 bottom-0 z-30 h-[calc(1.5rem+env(safe-area-inset-bottom,0px))] bg-white md:hidden"
      />

      <nav
        aria-label="ناوبری پایین موبایل"
        className="fixed inset-x-0 bottom-[calc(1rem+env(safe-area-inset-bottom,0px))] z-40 mx-auto w-[calc(100%-32px)] max-w-xl rounded-2xl border-0 bg-black p-1.5 shadow-none backdrop-blur-xl md:hidden"
      >
        <AnimatePresence initial={false}>
          {isVisible ? (
            <motion.div
              key="nav-cart-bar"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ type: "spring", stiffness: 360, damping: 28 }}
              className="overflow-hidden"
            >
              <div className="pb-1.5">
                <CartBarContent
                  cartCount={cartCount}
                  cartSubtotal={cartSubtotal}
                  totalCartQuantity={totalCartQuantity}
                  isVisible={isVisible}
                  tone="dark"
                />
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>

        <div className="grid h-14 grid-cols-4 items-center gap-1">
          {items.map((item) => {
            const isActive = activeHref === item.href;

            return (
              <motion.div
                key={item.href}
                whileTap={{ scale: 0.94 }}
                transition={{ type: "spring", stiffness: 450, damping: 25 }}
                className="relative h-full"
              >
                <Link
                  href={item.href}
                  aria-current={isActive ? "page" : undefined}
                  className={`relative flex h-full w-full touch-manipulation flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-bold transition-colors duration-200 active:scale-95 ${
                    isActive
                      ? "text-white [&_svg]:stroke-[2.2]"
                      : "text-white/60 [&_svg]:stroke-2"
                  }`}
                >
                  {isActive ? (
                    <motion.div
                      layoutId="pill-nav-active-indicator"
                      className="pointer-events-none absolute inset-0 rounded-xl bg-white/12"
                      transition={{
                        type: "spring",
                        stiffness: 350,
                        damping: 22,
                        mass: 0.8,
                        bounce: 0.7,
                      }}
                    />
                  ) : null}

                  <span className="relative z-10 shrink-0" aria-hidden="true">
                    {item.icon}
                  </span>
                  <span className="relative z-10 truncate leading-none">
                    {item.label}
                  </span>
                </Link>
              </motion.div>
            );
          })}
        </div>
      </nav>
    </>
  );
}
