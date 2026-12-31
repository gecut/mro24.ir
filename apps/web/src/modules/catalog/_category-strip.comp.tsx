import { categoryTree } from "@/shared/lib";
import { CategoryTile } from "@/shared/ui";

import type { AwaitedCatalogFacets } from "./awaited.types";

export type CategoryStripProps = {
  categories: AwaitedCatalogFacets["categories"];
  /** The slug of the listing on the screen. */
  current: null | string;
};

/** The families of the shop above the listing: a row to swipe on a phone, one line of tiles on a wide screen. */
export function CategoryStrip({ categories, current }: CategoryStripProps) {
  const families = categoryTree(categories);
  const parentOfCurrent = categories.find((category) => category.slug === current)?.parentId;

  if (families.length < 2) return null;

  return (
    <nav aria-label="دسته‌بندی‌ها" className="mt-4 lg:mt-6">
      <ul className="hide-scrollbar -mx-4 flex snap-x scroll-px-4 gap-2 overflow-x-auto overscroll-x-contain px-4 lg:mx-0 lg:grid lg:auto-cols-[minmax(0,9rem)] lg:grid-flow-col lg:gap-3 lg:overflow-visible lg:px-0">
        {families.map((family) => (
          <li key={family.slug} className="w-21 shrink-0 snap-start lg:w-auto">
            <CategoryTile
              href={`/shop/c/${family.slug}`}
              image={family.image}
              isCurrent={family.slug === current || (parentOfCurrent !== undefined && parentOfCurrent === family.id)}
              sizes="(max-width: 1023px) 84px, 144px"
              title={family.title}
            />
          </li>
        ))}
      </ul>
    </nav>
  );
}
