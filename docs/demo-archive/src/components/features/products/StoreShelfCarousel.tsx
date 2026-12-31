import Link from "next/link";
import { ProductShelf } from "@/components/features/products/ProductShelf";
import { formatNumber } from "@/lib/format";
import type { Category, Product } from "@/types/product";

interface StoreShelfCarouselProps {
  category: Category;
  products: Product[];
}

/**
 * قفسه دسته‌بندی با کروسل افقی دو طبقه و کارت‌های استاندارد محصولات.
 */
export function StoreShelfCarousel({
  category,
  products,
}: StoreShelfCarouselProps) {
  if (products.length === 0) return null;

  return (
    <div id={`shelf-${category.slug}`} className="scroll-mt-24 space-y-3">
      <div className="flex items-center justify-between gap-3 px-4 sm:px-6">
        <div className="flex items-center gap-2">
          <h3 className="text-base font-black text-foreground sm:text-xl">
            {category.name}
          </h3>
          <span className="rounded-full bg-default/60  px-2.5 py-0.5 text-[10px] font-bold text-muted sm:text-xs">
            {formatNumber(products.length)} کالا
          </span>
        </div>

        <Link
          href={`/products?category=${category.slug}`}
          className="inline-flex min-h-9 items-center justify-center rounded-lg bg-default/60 px-3 py-1.5 text-[11px] font-bold text-foreground transition-colors hover:bg-primary hover:text-primary-foreground sm:px-4 sm:text-xs"
        >
          مشاهده همه
        </Link>
      </div>

      <ProductShelf products={products} mobileLayout="scroll" rows={2} />
    </div>
  );
}
