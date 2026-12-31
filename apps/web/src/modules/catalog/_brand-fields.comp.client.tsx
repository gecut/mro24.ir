"use client";

import { CheckboxGroup } from "@heroui/react";
import { cn } from "@heroui/styles";

import type { AwaitedCatalogFacets } from "./awaited.types";

import { type FilterGround, filterRowClass } from "./_filter-chip-look.constants";
import { TagChip } from "./_tag-chip.comp.client";

type CatalogBrandFieldsProps = {
  brands: AwaitedCatalogFacets["brands"];
  ground: FilterGround;
  onChange: (brands: string[]) => void;
  selectedBrands: string[];
};

/** The brand filter: several brands at once. A long list scrolls inside its own part of the panel. */
export function CatalogBrandFields({ brands, ground, onChange, selectedBrands }: CatalogBrandFieldsProps) {
  return (
    <CheckboxGroup
      aria-label="برند"
      data-base-ui-swipe-ignore
      name="brand"
      onChange={onChange}
      value={selectedBrands}
    >
      <div className={cn(filterRowClass[ground], ground === "panel" && "max-h-60 overflow-y-auto overscroll-contain")}>
        {brands.map((brand) => <TagChip key={brand.slug} ground={ground} title={brand.title} value={brand.slug} />)}
      </div>
    </CheckboxGroup>
  );
}
