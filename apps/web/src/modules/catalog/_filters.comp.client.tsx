"use client";

import { Button } from "@heroui/react";

import { CatalogFilterFields } from "./_filter-fields.comp.client";
import { useCatalogFilters } from "./filters.feature.client";

/** The filters beside the results of a wide screen; every choice counts at once. */
export function CatalogFilters() {
  const { change, changePrice, facets, filters, hasActiveFilters, offersSale, price, reset } = useCatalogFilters();

  return (
    <div className="bg-surface-secondary rounded-surface grid gap-6 p-6">
      <h2 className="sr-only">فیلترها</h2>
      <CatalogFilterFields
        facets={facets}
        ground="panel"
        offersSale={offersSale}
        onChange={change}
        onPriceChange={changePrice}
        price={price}
        values={filters}
      />
      {hasActiveFilters ? (
        <Button className="bg-ink text-ink-foreground w-full" onPress={reset} variant="ghost">
          پاک کردن فیلترها
        </Button>
      ) : null}
    </div>
  );
}
