"use client";

import { Button } from "@heroui/react";
import { useMediaQuery } from "@reactuses/core/useMediaQuery";
import { useUpdateEffect } from "@reactuses/core/useUpdateEffect";
import { Tuning2 } from "@solar-icons/react-perf/category/settings/Linear";
import { useState } from "react";

import { formatNumber } from "@/shared/lib";
import { LatePart, useOverlay } from "@/shared/ui";

import { CatalogFilterDraftProvider } from "./_filter-draft.provider.client";
import { activeFilters } from "./_filter-labels.util";
import { sheetLostToOtherOverlay } from "./_sheet-lifecycle.hook";
import { CatalogSortButtons } from "./_sort-buttons.comp.client";
import { useCatalogData, useCatalogStatus } from "./listing.feature.client";

// Closed when the page opens. The browser gets it after the page, so the first press finds it there.
const loadFilterDrawer = () => import("./_filter-drawer.comp.client").then((module) => module.CatalogFilterDrawer);

/** What a phone has in the place of the filter panel: the way into the filter sheet, and the order of the list. */
export function CatalogMobileFilters() {
  const { activeOverlay, closeOverlay, isOpen, openOverlay } = useOverlay();
  const [isMounted, setMounted] = useState(false);
  const { facets } = useCatalogData();
  const { filters, identity } = useCatalogStatus();

  useUpdateEffect(() => {
    if (activeOverlay === "filter-sheet") closeOverlay();
  }, [identity]);

  const isDesktop = useMediaQuery("(min-width: 1024px)", false);
  useUpdateEffect(() => {
    if (isDesktop && activeOverlay === "filter-sheet") {
      closeOverlay();
      setMounted(false);
    }
  }, [isDesktop]);

  useUpdateEffect(() => {
    if (isMounted && sheetLostToOtherOverlay(activeOverlay)) setMounted(false);
  }, [activeOverlay]);

  const giveUp = () => {
    setMounted(false);
    closeOverlay();
  };
  const finish = (nextOpen: boolean) => {
    if (!nextOpen) setMounted(false);
  };

  // The search has its own field, so the badge counts only what the sheet holds.
  const activeCount = activeFilters({ ...filters, q: "" }, facets).length;

  return (
    <div className="min-w-0 lg:hidden">
      <div className="bg-surface-secondary rounded-surface grid grid-cols-2 gap-2 p-3" data-mobile-filter-bar="">
        <Button
          aria-haspopup="dialog"
          className="type-label w-full"
          onPress={() => {
            setMounted(true);
            openOverlay("filter-sheet");
          }}
          variant="primary"
        >
          <Tuning2 aria-hidden="true" className="size-4" />
          فیلترها
          {activeCount > 0 ? (
            <span className="bg-surface text-accent type-label grid min-w-5 place-items-center rounded-full px-1.5 tabular-nums">
              {formatNumber(activeCount)}
            </span>
          ) : null}
        </Button>
        {/* Five buttons in two columns: the last one takes its whole row. */}
        <CatalogSortButtons className="min-h-control w-full last:col-span-2" />
      </div>
      <LatePart isOpen={isMounted} load={loadFilterDrawer} onUnavailable={giveUp}>
        {(CatalogFilterDrawer) => (isMounted ? (
          <CatalogFilterDraftProvider resetOnNavigation={false} scope="all">
            <CatalogFilterDrawer close={closeOverlay} finish={finish} open={isOpen("filter-sheet")} />
          </CatalogFilterDraftProvider>
        ) : null)}
      </LatePart>
    </div>
  );
}
