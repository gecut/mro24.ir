import { ArrowLeft } from "@solar-icons/react-perf/category/arrows/Linear";
import Link from "next/link";
import { match } from "ts-pattern";

import { ProductCard } from "@/modules/catalog";
import { SectionHeader } from "@/shared/ui";

import type { HomeSection } from "./_composition.util";
import type { LandingData } from "./_data.types";

import { ProductsCarousel } from "./_products-carousel.comp.client";

export type BestSellersSectionProps = {
  products: LandingData["bestSellers"];
  variant: Extract<HomeSection, { key: "bestSellers" }>["variant"];
};

/** What sold most in the last 30 days, in one row or in rows of cards. */
export function BestSellersSection({ products, variant }: BestSellersSectionProps) {
  return (
    <section aria-labelledby="best-sellers-heading" className="py-section scroll-mt-header space-y-block" id="bestSellers">
      <div className="site-container">
        <SectionHeader
          actions={
            <Link className="min-h-control-sm text-accent inline-flex items-center gap-2 font-semibold" href="/shop/results?sort=best-selling">
              همه پرفروش‌ها
              <ArrowLeft className="size-5" />
            </Link>
          }
          id="best-sellers-heading"
          title="پرفروش‌ترین‌ها"
        />
      </div>
      {match(variant)
        .with("carousel", () => (
          <ProductsCarousel ariaLabel="پرفروش‌ترین محصولات">
            {products.map((product) => (
              <li key={product.id} className="product-slide-width me-3 shrink-0 sm:me-4 sm:w-52 md:w-56 lg:me-5 lg:w-60">
                <ProductCard product={product} titleAs="h3" />
              </li>
            ))}
          </ProductsCarousel>
        ))
        .with("grid", () => (
          <ul className="site-container grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {products.map((product) => (
              <li key={product.id} className="min-w-0">
                <ProductCard product={product} titleAs="h3" />
              </li>
            ))}
          </ul>
        ))
        .exhaustive()}
    </section>
  );
}
