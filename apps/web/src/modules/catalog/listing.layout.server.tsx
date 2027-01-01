import type { ReactNode } from "react";

import { Suspense } from "react";

import { BRAND_NAME } from "@/shared/lib";
import { isProductionBuild } from "@/shared/lib/server";
import { Breadcrumb, SectionHeading } from "@/shared/ui";

import { ListingFilters, ListingStrip } from "./_listing-frame.comp.client";
import { ListingFiltersSkeleton, ListingResultsSkeleton, ListingStripSkeleton } from "./_listing.skeleton";
import { ListingNavigationProvider } from "./_navigation.provider.client";
import { getCatalogFacets } from "./storefront.service.server";

// `next build` reaches no CMS. What it leaves out here stands in the image until the first render of the running server.
// The products stand outside of both parts: React goes on with a page of the image only where its tree is the same.
async function Strip() {
  return isProductionBuild() ? <ListingStripSkeleton /> : <ListingStrip facets={await getCatalogFacets()} />;
}

async function Filters() {
  return isProductionBuild() ? <ListingFiltersSkeleton /> : <ListingFilters facets={await getCatalogFacets()} />;
}

/**
 * Around every page of the listing: the title, the categories, the filters, and a place for the products. A visitor who comes
 * from elsewhere sees the frame at once. One who presses a filter keeps the old products until the new ones are there,
 * because the boundary stands here and not in the pages.
 */
export function ListingLayout({ children }: { children: ReactNode }) {
  return (
    <ListingNavigationProvider>
      <div className="mx-auto max-w-7xl space-y-6 px-4 pb-8 sm:px-6">
        <Breadcrumb items={[{ href: "/", label: "خانه" }, { label: "محصولات" }]} />
        <SectionHeading as="h1" title={`محصولات هایپرمارکت ${BRAND_NAME}`} />

        <Suspense fallback={<ListingStripSkeleton />}>
          <Strip />
        </Suspense>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Suspense fallback={<ListingFiltersSkeleton />}>
            <Filters />
          </Suspense>
          <Suspense fallback={<ListingResultsSkeleton />}>{children}</Suspense>
        </div>
      </div>
    </ListingNavigationProvider>
  );
}
