"use client";

import type { ReactNode } from "react";

import { useCatalogListing } from "./listing.feature.client";

/**
 * The frame around the results that the server draws. While a press is on its way it is busy, which the products inside
 * show by `group-aria-busy/results`.
 */
export function ListingResults({ children }: { children: ReactNode }) {
  const { pending } = useCatalogListing();

  return (
    <section
      aria-busy={pending}
      aria-label="نتایج محصولات"
      className="group/results min-w-0 space-y-5 outline-none lg:col-span-9"
      data-focus-key="results"
      data-page-frame=""
      tabIndex={-1}
    >
      {children}
    </section>
  );
}
