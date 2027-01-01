"use client";

import { useDebounceFn } from "@reactuses/core/useDebounceFn";
import { useState } from "react";

import type { CatalogFilterValues } from "./_state.util";

import { chosenPrices, type PriceRange, priceScale, sliderPrices } from "./_price-scale.util";
import { useCatalogListing } from "./listing.feature.client";

export type CatalogFilters = ReturnType<typeof useCatalogFilters>;

/** How long the visitor pauses before a price or a search is applied. */
const pause = 400;

/** What a control shows before it is applied. A new applied value replaces it, for example after the visitor went back. */
type Draft<Value> = { applied: string; value: Value };

const priceKey = ({ max, min }: PriceRange) => `${min}-${max}`;

/** The filters of the listing: a choice is applied at once, a price and a search when the visitor pauses. */
export function useCatalogFilters() {
  const { commit, facets, filters } = useCatalogListing();
  const [priceDraft, setPriceDraft] = useState<Draft<PriceRange> | null>(null);
  const [searchDraft, setSearchDraft] = useState<Draft<string> | null>(null);
  const scale = priceScale(facets.priceRange?.maximumPrice ?? 0);
  const price = priceDraft?.applied === priceKey(filters) ? priceDraft.value : { max: filters.max, min: filters.min };

  const applyPrice = useDebounceFn((range: PriceRange) => {
    setPriceDraft(null);
    commit({ patch: range, type: "filters" });
  }, pause);
  const applySearch = useDebounceFn((text: string) => {
    // The field keeps what the visitor typed, the space at its end too, while the applied search is the trimmed one.
    setSearchDraft({ applied: text.trim(), value: text });
    commit({ query: text, type: "search" });
  }, pause);

  function reset() {
    applyPrice.cancel();
    applySearch.cancel();
    setPriceDraft(null);
    setSearchDraft(null);
    commit({ type: "reset" });
  }

  return {
    change: (patch: Partial<Omit<CatalogFilterValues, "max" | "min">>) => commit({ patch, type: "filters" }),
    facets,
    filters,
    price: {
      change: (values: readonly [number, number]) => {
        const range = chosenPrices(values, scale);

        setPriceDraft({ applied: priceKey(filters), value: range });
        applyPrice.run(range);
      },
      ...scale,
      /** The two ends of the slider: already the range that is not applied yet. */
      values: sliderPrices(price, scale),
    },
    reset,
    search: {
      change: (text: string) => {
        setSearchDraft({ applied: filters.q, value: text });
        applySearch.run(text);
      },
      text: searchDraft?.applied === filters.q ? searchDraft.value : filters.q,
    },
  };
}
