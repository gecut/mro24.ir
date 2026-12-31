"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ClockCircleIcon } from "@solar-icons/react/linear";
import { ProductShelf } from "@/components/features/products/ProductShelf";
import { formatTwoDigits } from "@/lib/format";
import {
  computeFlashOfferSecondsLeft,
  DEFAULT_FLASH_OFFER_SECONDS,
  getEarliestFlashOfferEndAt,
} from "@/lib/product";
import type { Product } from "@/types/product";

interface FlashOffersSectionProps {
  products: Product[];
}

export function FlashOffersSection({ products }: FlashOffersSectionProps) {
  const flashOfferEndsAt = getEarliestFlashOfferEndAt(products);
  const [secondsLeft, setSecondsLeft] = useState(DEFAULT_FLASH_OFFER_SECONDS);

  useEffect(() => {
    const rafId = requestAnimationFrame(() => {
      setSecondsLeft(computeFlashOfferSecondsLeft(flashOfferEndsAt));
    });
    const timer = setInterval(() => {
      setSecondsLeft(computeFlashOfferSecondsLeft(flashOfferEndsAt));
    }, 1000);

    return () => {
      cancelAnimationFrame(rafId);
      clearInterval(timer);
    };
  }, [flashOfferEndsAt]);

  const hours = Math.floor(secondsLeft / 3600);
  const minutes = Math.floor((secondsLeft % 3600) / 60);
  const seconds = secondsLeft % 60;

  return (
    <section
      aria-label="آفر موقت و تخفیف‌های ویژه"
      className="section-animate w-full space-y-4"
    >
      <div className="mx-auto max-w-7xl space-y-1.5 px-4 text-center sm:px-6 sm:text-right">
        <span className="inline-block rounded-lg bg-primary px-3 py-1 text-[10px] font-black text-primary-foreground sm:text-[11px]">
          پیشنهاد شگفت‌انگیز امروز
        </span>
        <h2 className="text-lg font-black text-foreground sm:text-[clamp(1.25rem,1.2vw+0.85rem,1.625rem)]">
          محصولات در تخفیف و آفر موقت
        </h2>
      </div>

      <div className="w-full overflow-hidden bg-primary py-6 text-primary-foreground md:py-10 lg:py-12">
        <div className="mx-auto max-w-7xl space-y-4 md:space-y-6">
          <div className="flex flex-wrap items-center px-4 sm:px-6 justify-between gap-3">
            <div
              aria-label="زمان باقی‌مانده تا پایان آفر"
              className="flex min-h-11  items-center gap-2 rounded-xl bg-background px-3.5 py-2 text-foreground tabular-nums sm:px-4"
            >
              <ClockCircleIcon size={18} className="shrink-0 text-primary" />
              <span
                dir="ltr"
                className="inline-flex mt-0.5  text-red-700 items-center gap-1.5"
              >
                <span className="text-xs font-black sm:text-sm">
                  {formatTwoDigits(hours)}
                </span>
                <span className="text-xs font-black text-muted">:</span>
                <span className="text-xs font-black sm:text-sm">
                  {formatTwoDigits(minutes)}
                </span>
                <span className="text-xs font-black text-muted">:</span>
                <span className="text-xs font-black sm:text-sm">
                  {formatTwoDigits(seconds)}
                </span>
              </span>
            </div>

            <Link
              href="/products?discount=true"
              className="inline-flex min-h-11  items-center justify-center rounded-lg bg-secondary px-4 py-2.5 text-[11px] font-extrabold text-secondary-foreground transition-colors hover:bg-background hover:text-foreground sm:px-5 sm:text-xs"
            >
              مشاهده همه تخفیف‌ها
            </Link>
          </div>
          <ProductShelf
            products={products}
            surfaceClassName="bg-background"
            actionTone="secondary"
            mdColumns={2}
            mobileLayout="scroll"
            rows={2}
          />
        </div>
      </div>
    </section>
  );
}
