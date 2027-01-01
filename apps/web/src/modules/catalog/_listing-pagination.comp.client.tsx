"use client";

import { Pagination } from "@/shared/ui";

import { useCatalogListing } from "./listing.feature.client";

/** The pages of the listing. A press changes the products in place. */
export function ListingPagination({ currentPage, totalPages }: { currentPage: number; totalPages: number }) {
  const { commit, href } = useCatalogListing();

  return (
    <Pagination
      className="lg:col-span-12"
      currentPage={currentPage}
      hrefFor={(page) => href({ page, type: "page" })}
      onNavigate={(page) => commit({ page, type: "page" })}
      totalPages={totalPages}
    />
  );
}
