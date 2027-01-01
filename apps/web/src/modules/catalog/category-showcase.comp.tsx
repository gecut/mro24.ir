import Link from "next/link";

import { type Category, CategoryItem } from "./_category-item.comp";
import { catalogHref, wholeShop } from "./_state.util";

const title = "دسته‌بندی‌ها";

/** The categories of the home page: each one leads to its products. */
export function CategoryShowcase({ categories }: { categories: ReadonlyArray<Category> }) {
  return (
    <section aria-label={title} className="section-animate mx-auto max-w-7xl px-4 sm:px-6">
      <h2 className="my-2 text-center text-lg font-black text-foreground sm:mb-4 sm:text-right sm:text-[clamp(1.25rem,1.2vw+0.85rem,1.625rem)] md:mb-5">
        {title}
      </h2>
      <div className="grid grid-cols-4 gap-x-1.5 gap-y-3 sm:gap-3 md:gap-4 lg:grid-cols-8 lg:gap-3">
        {categories.map((category) => (
          <Link
            key={String(category.id)}
            className="block focus-visible:outline-none"
            href={catalogHref(wholeShop({ category: category.slug }))}
          >
            <CategoryItem category={category} />
          </Link>
        ))}
      </div>
    </section>
  );
}
