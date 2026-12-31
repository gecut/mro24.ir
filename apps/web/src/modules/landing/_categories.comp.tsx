import { cn } from "@heroui/styles";
import { ArrowLeft } from "@solar-icons/react-perf/category/arrows/Linear";
import Link from "next/link";
import { match } from "ts-pattern";

import { categoryTree } from "@/shared/lib";
import { CategoryTile, CdnImage, SectionHeader } from "@/shared/ui";

import type { HomeSection } from "./_composition.util";
import type { LandingData } from "./_data.types";

type CategoriesSectionProps = {
  categories: LandingData["categories"];
  variant: Extract<HomeSection, { key: "categories" }>["variant"];
};

type Category = LandingData["categories"][number];

/** Three columns when that fills every row, else four. */
function phoneColumns(count: number): string {
  return count % 4 !== 0 && count % 3 === 0 ? "grid-cols-3" : "grid-cols-4";
}

/** Small squares: some rows on a phone, one line from lg. */
function CategoryTiles({ categories }: { categories: Category[] }) {
  const shown = categories.slice(0, 10);

  return (
    <ul className={cn("mt-6 grid gap-2 sm:grid-cols-5 sm:gap-3 lg:auto-cols-fr lg:grid-flow-col lg:grid-cols-none", phoneColumns(shown.length))}>
      {shown.map((category) => (
        <li key={String(category.id)} className="min-w-0">
          <CategoryTile href={`/shop/c/${category.slug}`} image={category.image} sizes="(max-width: 639px) 33vw, (max-width: 1023px) 20vw, 12vw" title={category.title} />
        </li>
      ))}
    </ul>
  );
}

/** Large cards: the photo carries the card and the name sits under it, on the card's own fill. */
function CategoryCards({ categories }: { categories: Category[] }) {
  return (
    <ul className="mt-block grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
      {/* Twelve fill whole rows at two, three and four columns. */}
      {categories.slice(0, 12).map((category) => (
        <li key={String(category.id)} className="min-w-0">
          <Link
            className="group bg-surface-secondary/70 pointer-fine:hover:bg-surface-secondary active:bg-surface-secondary rounded-card duration-fast ease-standard focus-visible:outline-accent flex h-full flex-col overflow-hidden transition-colors focus-visible:outline-2 focus-visible:outline-offset-4"
            href={`/shop/c/${category.slug}`}
          >
            <div className="relative aspect-[4/3] shrink-0">
              <CdnImage alt="" className="object-contain p-3" fallbackType="product" fill media={category.image} sizes="(max-width: 767px) 50vw, (max-width: 1023px) 33vw, 25vw" variant="card" />
            </div>
            <div className="flex flex-1 items-center justify-between gap-2 p-3 sm:p-4">
              <h3 className="type-body min-w-0 font-semibold text-balance wrap-anywhere">
                {category.title}
              </h3>
              <ArrowLeft
                aria-hidden="true"
                className="text-accent duration-fast ease-standard size-5 shrink-0 transition-transform motion-safe:pointer-fine:group-hover:-translate-x-1"
              />
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** The shop's categories: many small tiles, or a few large cards. */
export function CategoriesSection({ categories, variant }: CategoriesSectionProps) {
  if (categories.length === 0) return null;

  // Only the categories ticked «نمایش در صفحه اصلی» arrive here; each family reads in order,
  // the parent and then its children.
  const ordered = categoryTree(categories).flatMap(({ children, ...root }) => [root, ...children]);

  return (
    <section
      aria-labelledby="categories-heading"
      className="site-container py-section scroll-mt-header"
      id="categories"
    >
      <SectionHeader className="justify-center sm:justify-between" id="categories-heading" title="دسته‌بندی‌ها" />
      {match(variant)
        .with("tiles", () => <CategoryTiles categories={ordered} />)
        .with("grid", () => <CategoryCards categories={ordered} />)
        .exhaustive()}
    </section>
  );
}
