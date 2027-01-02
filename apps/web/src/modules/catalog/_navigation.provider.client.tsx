"use client";

import type { ReactNode } from "react";

import { useRouter } from "next/navigation";
import { createContext, use, useCallback, useEffect, useOptimistic, useRef, useState, useTransition } from "react";

import type { CatalogState } from "./_state.util";

import { findShown, focusSelector, isShown, resultsSelector } from "./_focus-return.util";
import { showNewResults } from "./_results-place.util";
import { catalogHref } from "./_state.util";

type LeftFocus = {
  /** The address that the press leads to. */
  href: string;
  selector: string;
  /** The press turned the page of the results. */
  turnsPage: boolean;
};

type ListingNavigation = {
  /** The results of this address are on the screen, `total` of them on all pages. Shows them if needed and gives the focus back. */
  arrive: (href: string, total: number) => void;
  /** The state of the last press while its results load. */
  asked: CatalogState | null;
  /** Whether a phone shows the filters. Here, because a filter may lead to another page and the filters stay. */
  areFiltersOpen: boolean;
  go: (next: CatalogState, turnsPage: boolean) => void;
  pending: boolean;
  setFiltersOpen: (areOpen: boolean) => void;
  /** How many products the results on the screen hold; 0 until they are there. */
  total: number;
};

/** The button that opens the filters of a phone. */
const filtersSelector = '[data-focus-key="filters"]';

const ListingNavigationContext = createContext<ListingNavigation | null>(null);

/**
 * Lives in the layout of the listing, so one press shows in the filter panel and in the results alike. The address is the
 * only store: a press goes to the next address, and a further press before the answer builds on it and replaces it. The
 * page stays where the visitor pressed; `jumpToResults` says when it goes to the new results.
 */
export function ListingNavigationProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [asked, showAsked] = useOptimistic<CatalogState | null>(null);
  const [areFiltersOpen, setFiltersOpen] = useState(false);
  const [total, setTotal] = useState(0);
  const left = useRef<LeftFocus | null>(null);

  const go: ListingNavigation["go"] = (next, turnsPage) => {
    const href = catalogHref(next);

    left.current = { href, selector: focusSelector(document.activeElement), turnsPage };
    startTransition(() => {
      showAsked(next);
      router.push(href, { scroll: false });
    });
  };
  // The first filter leads from a stored page to `/shop/results`, where the results and their controls are new ones.
  const arrive = useCallback<ListingNavigation["arrive"]>((href, count) => {
    const { current } = left;

    setTotal(count);
    if (current?.href !== href) return;
    left.current = null;
    // The jump belongs to the press: Back and a link keep the place that Next.js gives them.
    showNewResults(current.turnsPage);
    const { activeElement } = document;

    if (activeElement && activeElement !== document.body && isShown(activeElement)) return;
    (findShown(current.selector) ?? findShown(resultsSelector))?.focus({ preventScroll: true });
  }, []);

  // Back and Forward abandon a press that is still on its way: its results are not waited for any more.
  useEffect(() => {
    const forget = () => {
      left.current = null;
    };

    window.addEventListener("popstate", forget);

    return () => window.removeEventListener("popstate", forget);
  }, []);

  // A filter in the sheet may have led to another page, whose button for the filters is a new one.
  useEffect(() => {
    if (!areFiltersOpen) return;

    return () => {
      const giveBack = () => {
        const { activeElement } = document;

        if (findShown("[role=dialog]")) setTimeout(giveBack, 50);
        else if (!activeElement || activeElement === document.body || !isShown(activeElement)) findShown(filtersSelector)?.focus({ preventScroll: true });
      };

      setTimeout(giveBack, 50);
    };
  }, [areFiltersOpen]);

  return (
    <ListingNavigationContext value={{ areFiltersOpen, arrive, asked, go, pending, setFiltersOpen, total }}>
      {children}
    </ListingNavigationContext>
  );
}

export function useListingNavigation(): ListingNavigation {
  const value = use(ListingNavigationContext);

  if (!value) throw new Error("ListingNavigationProvider is required");

  return value;
}
