"use client";

import type { ReactNode } from "react";

import { useLayoutEffect } from "react";

import type { CatalogAction, CatalogState } from "./_state.util";
import type { AwaitedCatalogFacets } from "./awaited.types";

import { useListingNavigation } from "./_navigation.provider.client";
import { catalogHref, nextCatalogState } from "./_state.util";
import { CatalogListingContext } from "./listing.feature.client";

type CatalogProviderProps = {
  /** The state of the address: from the server around the results, from the address itself around the filter panel. */
  applied: CatalogState;
  children: ReactNode;
  facets: AwaitedCatalogFacets;
};

/** Serves one part of the listing with its state, its choices and the commands that change the address. */
export function CatalogProvider({ applied, children, facets }: CatalogProviderProps) {
  const { areFiltersOpen, asked, go, pending, setFiltersOpen, total } = useListingNavigation();
  const filters = asked ?? applied;
  const href = (action: CatalogAction) => catalogHref(nextCatalogState(filters, action));
  const commit = (action: CatalogAction) => {
    const next = nextCatalogState(filters, action);

    if (catalogHref(next) !== catalogHref(filters)) go(next, action.type === "page");
  };

  return (
    <CatalogListingContext value={{ areFiltersOpen, commit, facets, filters, href, pending, setFiltersOpen, total }}>
      {children}
    </CatalogListingContext>
  );
}

/** Stands with the results and tells when those of an address are on the screen. */
export function ResultsArrival({ href, total }: { href: string; total: number }) {
  const { arrive } = useListingNavigation();

  useLayoutEffect(() => arrive(href, total));

  return null;
}
