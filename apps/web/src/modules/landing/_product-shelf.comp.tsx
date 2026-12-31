import { cn } from "@heroui/styles";

import { ProductCard } from "@/modules/catalog";

import type { LandingData } from "./_data.types";

export type ProductShelfProps = {
  label: string;
  products: LandingData["featuredProducts"];
  rows: 1 | 2;
  /** `raised` puts white cards on a coloured band. */
  surface?: "muted" | "raised";
};

/** Too few to fill two rows of a phone. */
const singleRowCount = 4;

/**
 * Cards side by side. Up to lg the shelf is swiped, in one row or in two, with the edge of the next card in view; from lg
 * it is a grid of five, which shows as many full cards as its rows hold. It needs no script.
 */
export function ProductShelf({ label, products, rows, surface = "muted" }: ProductShelfProps) {
  const isDouble = rows === 2 && products.length > singleRowCount;

  return (
    <div className="site-container">
      <ul
        aria-label={label}
        className={cn(
          "hide-scrollbar -mx-4 grid snap-x scroll-px-4 grid-flow-col gap-3 overflow-x-auto overscroll-x-contain px-4 sm:mx-0 sm:scroll-px-0 sm:px-0 md:gap-4",
          "lg:grid-flow-row lg:grid-cols-5 lg:grid-rows-none lg:overflow-visible",
          isDouble ? "grid-rows-2 lg:*:nth-[n+11]:hidden" : "grid-rows-1 lg:*:nth-[n+6]:hidden",
        )}
      >
        {products.map((product) => (
          <li key={product.id} className="product-slide-width min-w-0 snap-start sm:w-52 lg:w-auto">
            <ProductCard product={product} surface={surface} titleAs="h3" />
          </li>
        ))}
      </ul>
    </div>
  );
}
