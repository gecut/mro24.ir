"use client";

import { useRef, useState } from "react";

import { browserApi } from "@/shared/lib/client";

import type { LandingData } from "./_data.types";

/** The most products of one shelf, as in the first one that the CMS sends. */
const shelfSize = 10;

type Products = NonNullable<LandingData["firstShelf"]>["products"];
type Shelf = { kind: "failed" } | { kind: "loading" } | { kind: "ready"; products: Products; total: number };
type Shelves = Partial<Record<string, Shelf>>;

type LandingShelvesOptions = Pick<LandingData, "categories" | "firstShelf">;

/** The products of one category at a time. The first shelf comes with the page; the others are read when they are chosen. */
export function useLandingShelves({ categories, firstShelf }: LandingShelvesOptions) {
  const [chosen, setChosen] = useState<null | string>(null);
  const [read, setRead] = useState<Shelves>({});
  const asked = useRef(new Set<string>());
  const category = categories.find(({ slug }) => slug === (chosen ?? firstShelf?.categorySlug)) ?? categories[0] ?? null;

  function shelfOf(slug: string): Shelf {
    if (firstShelf?.categorySlug === slug) {
      return { kind: "ready", products: firstShelf.products, total: firstShelf.totalItems };
    }

    return read[slug] ?? { kind: "loading" };
  }

  async function select(slug: string) {
    setChosen(slug);
    if (firstShelf?.categorySlug === slug || asked.current.has(slug)) return;
    const keep = (shelf: Shelf) => setRead((current) => ({ ...current, [slug]: shelf }));

    asked.current.add(slug);
    keep({ kind: "loading" });
    try {
      const { items, totalItems } = await browserApi.catalog.listing({ category: slug, pageSize: shelfSize, sort: "newest" });

      keep({ kind: "ready", products: items, total: totalItems });
    } catch {
      // `browserApi` has logged it. The next press on the category asks again.
      asked.current.delete(slug);
      keep({ kind: "failed" });
    }
  }

  return { category, select, shelf: category ? shelfOf(category.slug) : null };
}
