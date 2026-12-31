"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { catalogResultsHref } from "@/shared/lib";

import { useSuggestions } from "./_suggestions.feature.client";
import { shownResults } from "./_suggestions.util";

/** The live search of the shop: its text, the products found for it and the ways on. `pageSize`: how many products the look has room for. */
export function useSearchField({ pageSize }: { pageSize: number }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const term = query.trim();
  const results = shownResults(useSuggestions(query, pageSize));

  return {
    /** Opens the product of a result and starts the next search empty. */
    openProduct: (slug: string) => {
      setQuery("");
      router.push(`/shop/${slug}`);
    },
    query,
    /** What the shop has for the text, or null without a text and until the first answer. The last results stay while the next ones are on their way. */
    results: term === "" ? null : results,
    setQuery,
    /** Opens all results of the text; false without one. */
    showAll: () => {
      if (term === "") return false;
      router.push(catalogResultsHref({ q: term }));

      return true;
    },
  };
}
