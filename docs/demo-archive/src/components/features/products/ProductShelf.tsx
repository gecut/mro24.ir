import { ProductCard } from "@/components/features/products/ProductCard";
import type { Product } from "@/types/product";

interface ProductShelfProps {
  products: Product[];
  surfaceClassName?: string;
  actionTone?: "primary" | "secondary";
  mdColumns?: 2 | 3;
  mobileLayout?: "grid" | "scroll";
  rows?: 1 | 2;
}

/**
 * Renders products either as a 2-column grid on mobile (default) or a horizontal
 * snap carousel when `mobileLayout="scroll"` (1 or 2 tiers).
 */
export function ProductShelf({
  products,
  surfaceClassName,
  actionTone = "secondary",
  mdColumns = 3,
  mobileLayout = "grid",
  rows = 1,
}: ProductShelfProps) {
  const mdGridClass = mdColumns === 2 ? "md:grid-cols-3" : "md:grid-cols-3";
  const lgDesktopRowsClass =
    products.length >= 10
      ? products.length > 10
        ? "lg:grid-rows-2 lg:auto-cols-[calc((100%-5rem)/5.2)]"
        : "lg:grid-rows-2 lg:auto-cols-[calc((100%-4rem)/5)]"
      : products.length > 5
        ? "lg:grid-rows-1 lg:auto-cols-[calc((100%-5rem)/5.2)]"
        : "lg:grid-rows-1 lg:auto-cols-[calc((100%-4rem)/5)]";

  const scrollClass =
    rows === 2
      ? `grid snap-x snap-mandatory grid-flow-col grid-rows-2 gap-3 overflow-x-auto px-4 pb-0 scroll-px-4 scrollbar-none auto-cols-[calc((100%-1.5rem)/2.5)] sm:auto-cols-[calc((100%-2rem)/2.8)] sm:px-6 sm:scroll-px-6 md:auto-cols-[calc((100%-3rem)/3.2)] md:gap-4 ${lgDesktopRowsClass} [&>*]:snap-start`
      : `flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-0 scroll-px-4 scrollbar-none sm:px-6 sm:scroll-px-6 md:grid ${mdGridClass} md:gap-4 md:overflow-visible md:px-6 lg:grid-cols-5 [&>*]:w-[calc((100%-1.5rem)/2.5)] [&>*]:shrink-0 [&>*]:snap-start md:[&>*]:w-auto`;

  const containerClass =
    mobileLayout === "scroll"
      ? scrollClass
      : `grid grid-cols-2 gap-3 sm:gap-4 ${mdGridClass} lg:grid-cols-5`;

  return (
    <div className={containerClass}>
      {products.map((product) => (
        <ProductCard
          key={product.id}
          product={product}
          surfaceClassName={surfaceClassName}
          actionTone={actionTone}
        />
      ))}
    </div>
  );
}
