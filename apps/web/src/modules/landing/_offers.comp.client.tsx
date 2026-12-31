"use client";

import Link from "next/link";

import { ProductShelf } from "@/modules/catalog";

import type { LandingData } from "./_data.types";

import { Countdown } from "./_countdown.comp.client";
import { useLandingOffers } from "./offers.feature.client";

/** The products with a sale that ends at a set time, on a green band, and the time until the first one ends. */
export function OffersSection({ offers }: { offers: LandingData["offers"] }) {
  const running = useLandingOffers(offers);

  if (running.endsAt === null) return null;

  return (
    <section aria-label="آفر موقت و تخفیف‌های ویژه" className="section-animate w-full space-y-4">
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
            <Countdown endsAt={running.endsAt} />
            <Link
              className="inline-flex min-h-11 items-center justify-center rounded-lg bg-secondary px-4 py-2.5 text-[11px] font-extrabold text-secondary-foreground transition-colors hover:bg-background hover:text-foreground sm:px-5 sm:text-xs"
              href="/shop/results?onSale=1"
            >
              مشاهده همه تخفیف‌ها
            </Link>
          </div>
          <ProductShelf products={running.offers} surfaceClassName="bg-background" />
        </div>
      </div>
    </section>
  );
}
