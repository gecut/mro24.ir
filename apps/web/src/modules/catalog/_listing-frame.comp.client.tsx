"use client";

import type { ReactNode } from "react";

import type { AwaitedCatalogFacets } from "./awaited.types";

import { AddressState } from "./_address-state.provider.client";
import { CategoryStrip } from "./_category-strip.comp.client";
import { FilterPanel } from "./_filter-panel.comp.client";
import { FilterSheet } from "./_filter-sheet.comp.client";
import { CatalogProvider } from "./_listing.provider.client";

/** Everything around the products that stays while they change: the categories and the filters. */
export function ListingFrame({ children, facets }: { children: ReactNode; facets: AwaitedCatalogFacets }) {
  return (
    <>
      <AddressState>
        {(applied) => (
          <CatalogProvider applied={applied} facets={facets}>
            <CategoryStrip />
          </CatalogProvider>
        )}
      </AddressState>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <AddressState>
          {(applied) => (
            <CatalogProvider applied={applied} facets={facets}>
              <FilterPanel />
              <FilterSheet />
            </CatalogProvider>
          )}
        </AddressState>
        {children}
      </div>
    </>
  );
}
