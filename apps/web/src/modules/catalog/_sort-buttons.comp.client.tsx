"use client";

import { Button } from "@heroui/react";
import { cn } from "@heroui/styles";

import { catalogSortOptions } from "./_sort-options.constants";
import { useCatalogCommands, useCatalogStatus } from "./listing.feature.client";

/** One button for each order of the list; the chosen one is black. The parent lays them out. */
export function CatalogSortButtons({ className }: { className?: string }) {
  const { filters } = useCatalogStatus();
  const { commit } = useCatalogCommands();

  return catalogSortOptions.map((option) => (
    <Button
      key={option.value}
      aria-pressed={filters.sort === option.value}
      // The focus finds the same button in the next page of the listing (_navigation.provider.client.tsx).
      data-focus-key={`sort:${option.value}`}
      className={cn("bg-surface text-foreground aria-pressed:bg-ink aria-pressed:text-ink-foreground type-label", className)}
      onPress={() => commit({ type: "sort", sort: option.value })}
      size="sm"
      variant="ghost"
    >
      {option.label}
    </Button>
  ));
}
