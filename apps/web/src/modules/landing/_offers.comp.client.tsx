"use client";

import type { LandingData } from "./_data.types";

import { Countdown } from "./_countdown.comp.client";
import { ProductShelf } from "./_product-shelf.comp";
import { SectionLink } from "./_section-link.comp";
import { useLandingOffers } from "./offers.feature.client";

export type OffersSectionProps = { offers: LandingData["offers"] };

/** The products with a sale that ends at a set time, on a green band, and the time until the first one ends. */
export function OffersSection({ offers }: OffersSectionProps) {
  const running = useLandingOffers(offers);

  if (running.endsAt === null) return null;

  return (
    <section aria-labelledby="offers-heading" className="pt-section scroll-mt-header grid grid-cols-1 gap-4" id="offers">
      <div className="site-container grid justify-items-center gap-2 text-center sm:justify-items-start sm:text-start">
        <span className="bg-accent text-accent-foreground type-caption rounded-soft-sm px-3 py-1 font-semibold">پیشنهاد شگفت‌انگیز امروز</span>
        <h2 className="type-section-title text-balance" id="offers-heading">
          محصولات در تخفیف و آفر موقت
        </h2>
      </div>
      <div className="bg-accent focus-on-accent grid grid-cols-1 gap-4 py-6 md:gap-6 md:py-10">
        <div className="site-container flex flex-wrap items-center justify-between gap-3">
          <Countdown endsAt={running.endsAt} />
          <SectionLink href="/shop/results?onSale=true" tone="ink">
            مشاهده همه تخفیف‌ها
          </SectionLink>
        </div>
        <ProductShelf label="محصولات در تخفیف" products={running.offers} rows={2} surface="raised" />
      </div>
    </section>
  );
}
