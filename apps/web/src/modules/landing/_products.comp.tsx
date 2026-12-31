import { cn } from "@heroui/styles";
import { match } from "ts-pattern";

import { categoryTree } from "@/shared/lib";
import { SectionHeader } from "@/shared/ui";

import type { HomeSection } from "./_composition.util";
import type { LandingData } from "./_data.types";

import { ProductShelf } from "./_product-shelf.comp";
import { SectionLink } from "./_section-link.comp";

export type FeaturedProductsSectionProps = {
  categories: LandingData["categories"];
  products: LandingData["featuredProducts"];
  variant: Extract<HomeSection, { key: "products" }>["variant"];
};

/** The families of the shop as one line of chips; each opens its listing. */
function CategoryLinks({ categories }: Pick<FeaturedProductsSectionProps, "categories">) {
  const families = categoryTree(categories);

  if (families.length < 2) return null;

  return (
    <nav aria-label="دسته‌های قفسه محصولات" className="site-container">
      <ul className="hide-scrollbar -mx-4 flex snap-x scroll-px-4 gap-2 overflow-x-auto overscroll-x-contain px-4 sm:mx-0 sm:flex-wrap sm:px-0">
        {families.map((family) => (
          <li key={family.slug} className="shrink-0 snap-start">
            <SectionLink href={`/shop/c/${family.slug}`}>{family.title}</SectionLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** The newest products: two rows on the white page, or one row on a green band. */
export function FeaturedProductsSection({ categories, products, variant }: FeaturedProductsSectionProps) {
  if (products.length === 0) return null;

  const isBand = match(variant)
    .with("band", () => true)
    .with("grid", () => false)
    .exhaustive();

  return (
    <section
      aria-labelledby="featured-products-heading"
      className={cn("scroll-mt-header grid grid-cols-1 gap-4 md:gap-6", isBand ? "pt-section" : "py-section")}
      id="products"
    >
      <div className="site-container">
        <SectionHeader actions={<SectionLink href="/shop">مشاهده همه</SectionLink>} id="featured-products-heading" title="تازه‌های قفسه فروشگاه" />
      </div>
      <CategoryLinks categories={categories} />
      {isBand ? (
        <div className="bg-accent focus-on-accent py-6 md:py-10">
          <ProductShelf label="محصولات تازه" products={products} rows={1} surface="raised" />
        </div>
      ) : (
        <ProductShelf label="محصولات تازه" products={products} rows={2} />
      )}
    </section>
  );
}
