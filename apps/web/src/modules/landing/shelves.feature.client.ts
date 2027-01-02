"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

import { apiQueries, browserApi } from "@/shared/lib/client";

import type { LandingData } from "./_data.types";

/** The most products of one shelf, as in the first one that the CMS sends. */
const shelfSize = 10;
const shelfLifetimeMs = 5 * 60_000;

type Products = NonNullable<LandingData["firstShelf"]>["products"];
type Shelf = { kind: "failed" } | { kind: "loading" } | { kind: "ready"; products: Products; total: number };

type LandingShelvesOptions = Pick<LandingData, "categories" | "firstShelf">;

const optionsOf = (category: string) => {
  const input = { category, pageSize: shelfSize, sort: "newest" as const };

  // Without the signal of the query: a category that is left while it loads still gets its answer.
  return { ...apiQueries.catalog.listing.queryOptions({ input }), queryFn: () => browserApi.catalog.listing(input) };
};

/** The products of one category at a time. The first shelf comes with the page; the others are read when they are chosen. */
export function useLandingShelves({ categories, firstShelf }: LandingShelvesOptions) {
  const [chosen, setChosen] = useState<null | string>(null);
  const category = categories.find(({ slug }) => slug === (chosen ?? firstShelf?.categorySlug)) ?? categories[0] ?? null;
  const isAsked = chosen !== null && chosen !== firstShelf?.categorySlug;
  const { data, isError, refetch } = useQuery({ ...optionsOf(category?.slug ?? ""), enabled: isAsked, staleTime: shelfLifetimeMs });

  function shelfOf(slug: string): Shelf {
    if (firstShelf?.categorySlug === slug) {
      return { kind: "ready", products: firstShelf.products, total: firstShelf.totalItems };
    }
    // Before a press the section loads, also when the cache knows the category from an earlier visit.
    if (!isAsked) return { kind: "loading" };
    if (data) return { kind: "ready", products: data.items, total: data.totalItems };

    // `browserApi` has logged the failure.
    return { kind: isError ? "failed" : "loading" };
  }

  const shelf = category ? shelfOf(category.slug) : null;

  async function select(slug: string) {
    setChosen(slug);
    // A press on the failed category that is shown asks again; another category asks by being chosen.
    if (slug === category?.slug && shelf?.kind === "failed") await refetch();
  }

  return { category, select, shelf };
}
