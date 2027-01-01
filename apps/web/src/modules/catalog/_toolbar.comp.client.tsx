"use client";

import { Button } from "@heroui/react";

import { formatNumber } from "@/shared/lib";

import type { CatalogState } from "./_state.util";

import { lastSpanClass } from "./_column-span.util";
import { useCatalogListing } from "./listing.feature.client";

const sortOptions: ReadonlyArray<{ label: string; value: CatalogState["sort"] }> = [
  { label: "جدیدترین", value: "newest" },
  { label: "محبوب‌ترین", value: "popular" },
  { label: "پرفروش‌ترین", value: "best-selling" },
  { label: "ارزان‌ترین", value: "price-asc" },
  { label: "گران‌ترین", value: "price-desc" },
];

/** Above the products: the filters of a phone, the order and the number of products. */
export function ListingToolbar({ totalItems }: { totalItems: number }) {
  const { commit, filters, setFiltersOpen } = useCatalogListing();

  return (
    <div className="flex flex-col gap-3 rounded-2xl bg-default/60 p-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
      <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-row sm:flex-wrap sm:items-center">
        <Button
          className="w-full rounded-lg px-4 py-2.5 text-xs font-bold sm:w-auto lg:hidden"
          data-focus-key="filters"
          onPress={() => setFiltersOpen(true)}
          size="sm"
          variant="primary"
        >
          فیلترها
        </Button>

        <span className="hidden text-xs font-bold text-muted sm:inline">مرتب‌سازی:</span>
        {sortOptions.map(({ label, value }, index) => {
          const isActive = filters.sort === value;

          return (
            <Button
              key={value}
              aria-pressed={isActive}
              className={`w-full rounded-lg px-3.5 py-2 text-xs font-bold sm:w-auto sm:py-1.5 ${lastSpanClass(index + 1, 1 + sortOptions.length)} ${
                isActive ? "" : "bg-background text-foreground"
              }`}
              data-focus-key={`sort:${value}`}
              onPress={() => commit({ sort: value, type: "sort" })}
              size="sm"
              variant={isActive ? "danger" : "tertiary"}
            >
              {label}
            </Button>
          );
        })}
      </div>

      <span className="text-xs font-extrabold text-primary" role="status">{formatNumber(totalItems)} کالا</span>
    </div>
  );
}
