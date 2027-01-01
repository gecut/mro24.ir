"use client";

import type { AwaitedCatalogFacets } from "./awaited.types";

import { AddressState } from "./_address-state.provider.client";
import { CategoryStrip } from "./_category-strip.comp.client";
import { FilterPanel } from "./_filter-panel.comp.client";
import { FilterSheet } from "./_filter-sheet.comp.client";
import { CatalogProvider } from "./_listing.provider.client";

/** The categories above the products. It stays while the products change. */
export function ListingStrip({ facets }: { facets: AwaitedCatalogFacets }) {
  return (
    <AddressState>
      {(applied) => (
        <CatalogProvider applied={applied} facets={facets}>
          <CategoryStrip />
        </CatalogProvider>
      )}
    </AddressState>
  );
}

/** The filters beside the products, and those of a phone. They stay while the products change. */
export function ListingFilters({ facets }: { facets: AwaitedCatalogFacets }) {
  return (
    <AddressState>
      {(applied) => (
        <CatalogProvider applied={applied} facets={facets}>
          <FilterPanel />
          <FilterSheet />
        </CatalogProvider>
      )}
    </AddressState>
  );
}
