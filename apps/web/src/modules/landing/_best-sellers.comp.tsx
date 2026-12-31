import { match } from "ts-pattern";

import { SectionHeader } from "@/shared/ui";

import type { HomeSection } from "./_composition.util";
import type { LandingData } from "./_data.types";

import { ProductShelf } from "./_product-shelf.comp";
import { SectionLink } from "./_section-link.comp";

export type BestSellersSectionProps = {
  products: LandingData["bestSellers"];
  variant: Extract<HomeSection, { key: "bestSellers" }>["variant"];
};

/** What sold most in the last 30 days, in one row or in two. */
export function BestSellersSection({ products, variant }: BestSellersSectionProps) {
  const rows = match(variant)
    .with("carousel", () => 1 as const)
    .with("grid", () => 2 as const)
    .exhaustive();

  return (
    <section aria-labelledby="best-sellers-heading" className="py-section scroll-mt-header grid grid-cols-1 gap-6" id="bestSellers">
      <div className="site-container">
        <SectionHeader
          actions={<SectionLink href="/shop/results?sort=best-selling">همه پرفروش‌ها</SectionLink>}
          id="best-sellers-heading"
          title="محصولات پرفروش اخیر"
        />
      </div>
      <ProductShelf label="پرفروش‌ترین محصولات" products={products} rows={rows} />
    </section>
  );
}
