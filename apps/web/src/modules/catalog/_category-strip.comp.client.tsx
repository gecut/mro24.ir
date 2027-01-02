"use client";

import { CategoryItem } from "./_category-item.comp";
import { useChosenInView } from "./_chosen-in-view.hook.client";
import { useCatalogListing } from "./listing.feature.client";

/** The categories above the products of the shop: a press filters them in place, and a second one shows all again. */
export function CategoryStrip() {
  const { commit, facets, filters } = useCatalogListing();
  const row = useChosenInView(filters.category);

  return (
    <section aria-label="دسته‌بندی‌ها" className="section-animate mx-auto max-w-7xl px-0 sm:px-0">
      <div ref={row} className="flex items-start gap-1.5 overflow-x-auto px-4 py-2 scroll-px-4 scrollbar-none sm:gap-2.5 sm:px-6 sm:scroll-px-6 lg:grid lg:grid-cols-8 lg:gap-3 lg:overflow-visible lg:px-0 lg:py-0">
        {facets.categories.map((category) => {
          const isActive = category.slug === filters.category;

          return (
            <button
              key={String(category.id)}
              aria-pressed={isActive}
              className="cursor-pointer border-0 bg-transparent p-0 focus-visible:outline-none"
              onClick={() => commit({ patch: { category: isActive ? null : category.slug }, type: "filters" })}
              type="button"
            >
              <CategoryItem category={category} isActive={isActive} isStrip />
            </button>
          );
        })}
      </div>
    </section>
  );
}
