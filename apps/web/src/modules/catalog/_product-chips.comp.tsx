import { cn } from "@heroui/styles";
import Link from "next/link";

import { catalogResultsHref } from "@/shared/lib";

import type { AwaitedProduct } from "./awaited.types";

const chipClass = "rounded-soft type-label inline-flex min-h-8 items-center px-3";
const linkClass = "bg-surface text-foreground pointer-fine:hover:text-accent duration-fast ease-standard transition-colors";

/** Above the name: the categories, the brand, and whether the product is there. */
export function ProductChips({ product }: { product: AwaitedProduct }) {
  return (
    <ul className="flex flex-wrap items-center gap-2">
      {product.categories.map(({ id, slug, title }) => (
        <li key={String(id)}>
          <Link className={cn(chipClass, linkClass)} href={`/shop/c/${slug}`}>{title}</Link>
        </li>
      ))}
      {product.brand ? (
        <li>
          <Link className={cn(chipClass, linkClass)} href={catalogResultsHref({ brand: product.brand.slug })}>برند: {product.brand.title}</Link>
        </li>
      ) : null}
      <li className={cn(chipClass, product.inStock ? "bg-accent text-accent-foreground" : "tone-sale")}>
        {product.inStock ? "موجود" : "ناموجود"}
      </li>
    </ul>
  );
}
