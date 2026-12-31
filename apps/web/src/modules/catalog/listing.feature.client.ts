"use client";

import { createContext, useContext } from "react";

import type { CatalogAction, CatalogState } from "./_state.util";
import type { AwaitedCatalogFacets } from "./awaited.types";

export type CatalogListing = {
  /** Shows the filters of a phone, or closes them. */
  areFiltersOpen: boolean;
  /** Leads to the results of one press. A press that changes nothing leads nowhere. */
  commit: (action: CatalogAction) => void;
  facets: AwaitedCatalogFacets;
  /** What the controls show: already the last press while its results load. */
  filters: CatalogState;
  /** The address that `commit` would lead to. */
  href: (action: CatalogAction) => string;
  pending: boolean;
  setFiltersOpen: (areOpen: boolean) => void;
  /** How many products the results on the screen hold, on all their pages; 0 until they are there. */
  total: number;
};

/** Filled by `CatalogProvider`. */
export const CatalogListingContext = createContext<CatalogListing | null>(null);

/** The listing around the caller: its state, its choices and the commands that change its address. */
export function useCatalogListing(): CatalogListing {
  const value = useContext(CatalogListingContext);

  if (!value) throw new Error("CatalogProvider is required");

  return value;
}
