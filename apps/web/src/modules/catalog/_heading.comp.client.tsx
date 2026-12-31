"use client";

import { BRAND_NAME } from "@/shared/lib";
import { Breadcrumbs } from "@/shared/ui";

import type { AwaitedCatalogFacets } from "./awaited.types";

import { AddressState } from "./_address-state.provider.client";
import { CategoryStrip } from "./_category-strip.comp";

type ListingHeadingProps = { categories: AwaitedCatalogFacets["categories"] };

/** Where the visitor is: the path, the name of the listing and the families of the shop. */
export function ListingHeading({ categories }: ListingHeadingProps) {
  return (
    <AddressState>
      {(applied) => {
        const category = categories.find((item) => item.slug === applied.category);

        return (
          <header className="min-w-0">
            <Breadcrumbs
              items={
                category
                  ? [{ href: "/", label: "خانه" }, { href: "/shop", label: "فروشگاه" }, { label: category.title }]
                  : [{ href: "/", label: "خانه" }, { label: "فروشگاه" }]
              }
            />
            <h1 className="type-section-title lg:type-page-title mt-4 text-balance wrap-anywhere">{category?.title ?? `محصولات ${BRAND_NAME}`}</h1>
            {category?.description ? (
              <p className="text-muted type-body mt-1 max-w-xl">{category.description}</p>
            ) : null}
            <CategoryStrip categories={categories} current={applied.category} />
          </header>
        );
      }}
    </AddressState>
  );
}
