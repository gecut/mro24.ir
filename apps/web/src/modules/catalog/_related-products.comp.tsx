import Link from "next/link";

import { SectionHeader } from "@/shared/ui";

import type { AwaitedCatalog, AwaitedProduct } from "./awaited.types";

import { ProductCard } from "./product-card.comp";

type RelatedProductsProps = {
  category?: AwaitedProduct["categories"][number];
  products: AwaitedCatalog["items"];
};

export function RelatedProducts({ category, products }: RelatedProductsProps) {
  if (products.length === 0) return null;

  return (
    <section
      aria-labelledby="related-products-title"
      className="mt-section grid gap-4"
    >
      <SectionHeader
        actions={
          <Link
            className="text-accent type-body inline-flex min-h-11 items-center font-semibold"
            href={category ? `/shop/c/${category.slug}` : "/shop"}
          >
            مشاهده همه
          </Link>
        }
        id="related-products-title"
        title="محصولات مشابه"
      />
      <ul className="grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-4">
        {products.map((product) => (
          <li
            key={String(product.id)}
            className="min-w-0"
          >
            <ProductCard product={product} titleAs="h3" />
          </li>
        ))}
      </ul>
    </section>
  );
}
