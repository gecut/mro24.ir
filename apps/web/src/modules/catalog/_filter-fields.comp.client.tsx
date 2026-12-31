"use client";

import type { ReactNode } from "react";

import { cn } from "@heroui/styles";

import type { PriceRange } from "./_price.util";
import type { CatalogFilterValues } from "./_state.util";
import type { AwaitedCatalogFacets } from "./awaited.types";

import { CatalogAvailabilityFields } from "./_availability-fields.comp.client";
import { CatalogBrandFields } from "./_brand-fields.comp.client";
import { CatalogCategoryFields } from "./_category-fields.comp.client";
import { type FilterGround } from "./_filter-chip-look.constants";
import { CatalogPriceField } from "./_price-field.comp.client";
import { CatalogTagFields } from "./_tag-fields.comp.client";
import { tagFilterGroups } from "./_tag-groups.util";

export type CatalogFilterFieldsProps = {
  facets: AwaitedCatalogFacets;
  ground: FilterGround;
  /** Whether the visitor may choose to see only products on sale. */
  offersSale: boolean;
  onChange: (patch: Partial<CatalogFilterValues>) => void;
  onPriceChange: (range: PriceRange) => void;
  price: PriceRange;
  values: Omit<CatalogFilterValues, "max" | "min">;
};

function Part({ children, title }: { children: ReactNode; title: string }) {
  return (
    <section className="grid min-w-0 gap-2.5">
      <h3 className="type-label">{title}</h3>
      {children}
    </section>
  );
}

/** Every filter of the listing, the same on the panel and in the sheet. A part without a choice is not there. */
export function CatalogFilterFields({ facets, ground, offersSale, onChange, onPriceChange, price, values }: CatalogFilterFieldsProps) {
  return (
    <div className="grid gap-6">
      {facets.categories.length > 0 ? (
        <Part title="دسته‌بندی">
          <CatalogCategoryFields
            categories={facets.categories}
            ground={ground}
            onChange={(category) => onChange({ category })}
            value={values.category}
          />
        </Part>
      ) : null}
      <div className={cn("rounded-card p-3.5", ground === "panel" ? "bg-surface" : "bg-surface-secondary")}>
        <CatalogPriceField
          fieldClassName={ground === "sheet" ? "bg-surface" : undefined}
          maximumAvailablePrice={facets.priceRange?.maximumPrice}
          maximumPrice={price.max}
          minimumAvailablePrice={facets.priceRange?.minimumPrice}
          minimumPrice={price.min}
          onChange={onPriceChange}
        />
      </div>
      {facets.brands.length > 0 ? (
        <Part title="برند">
          <CatalogBrandFields
            brands={facets.brands}
            ground={ground}
            onChange={(brand) => onChange({ brand })}
            selectedBrands={values.brand}
          />
        </Part>
      ) : null}
      <CatalogAvailabilityFields
        ground={ground}
        inStock={values.inStock}
        offersSale={offersSale}
        onChange={onChange}
        onSale={values.onSale}
      />
      {tagFilterGroups(facets.tags, values.tag).length > 0 ? (
        <Part title="ویژگی‌ها">
          <CatalogTagFields ground={ground} onChange={(tag) => onChange({ tag })} selectedTags={values.tag} tags={facets.tags} />
        </Part>
      ) : null}
    </div>
  );
}
