"use client";

import { resultSummary } from "./_result-summary.util";
import { CatalogSortButtons } from "./_sort-buttons.comp.client";
import { useCatalogData, useCatalogStatus } from "./listing.feature.client";

/** The head of the results: how many products there are, and from `lg` the order of the list. A phone has the order in its filter panel. */
export function CatalogToolbar() {
  const { facets, quantityOptions, totalItems } = useCatalogData();
  const { filters } = useCatalogStatus();
  const summary = resultSummary({
    categoryTitle:
      facets.categories.find((category) => category.slug === filters.category)
        ?.title ?? null,
    quantity: filters.qty,
    stops: quantityOptions,
    totalItems,
  });

  return (
    <div className="lg:bg-surface-secondary lg:rounded-card flex items-center justify-between gap-3 lg:flex-row-reverse lg:p-3">
      <h2 className="type-label min-w-0 tabular-nums outline-none" data-focus-key="results" tabIndex={-1}>
        <span className="text-accent">{summary.count}</span>
        {summary.detail ? (
          <span className="text-muted"> · {summary.detail}</span>
        ) : null}
      </h2>
      <nav aria-label="مرتب‌سازی محصولات" className="hidden shrink-0 items-center gap-2 lg:flex">
        <span className="text-muted type-label me-1 hidden xl:inline">مرتب‌سازی:</span>
        <CatalogSortButtons className="min-h-control-sm px-3.5" />
      </nav>
    </div>
  );
}
