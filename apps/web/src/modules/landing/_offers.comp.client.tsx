"use client";

import { ProductCard } from "@/modules/catalog";
import { SectionHeader } from "@/shared/ui";

import type { LandingData } from "./_data.types";

import { Countdown } from "./_countdown.comp.client";
import { ProductsCarousel } from "./_products-carousel.comp.client";
import { useLandingOffers } from "./offers.feature.client";

export type OffersSectionProps = { offers: LandingData["offers"] };

/** The products with a sale that ends at a set time, and the time until the first one ends. */
export function OffersSection({ offers }: OffersSectionProps) {
  const running = useLandingOffers(offers);

  if (running.endsAt === null) return null;

  return (
    <section aria-labelledby="offers-heading" className="py-section scroll-mt-header space-y-block" id="offers">
      <div className="site-container">
        <SectionHeader actions={<Countdown endsAt={running.endsAt} />} id="offers-heading" title="پیشنهادهای زمان‌دار" />
      </div>
      <ProductsCarousel ariaLabel="پیشنهادهای زمان‌دار">
        {running.offers.map((product) => (
          <li key={product.id} className="product-slide-width me-3 shrink-0 sm:me-4 sm:w-52 md:w-56 lg:me-5 lg:w-60">
            <ProductCard product={product} titleAs="h3" />
          </li>
        ))}
      </ProductsCarousel>
    </section>
  );
}
