import { ProductCard, type ProductCardProps } from "./product-card.comp.client";

export type ProductShelfProps = Pick<ProductCardProps, "surfaceClassName"> & {
  products: ReadonlyArray<ProductCardProps["product"]>;
};

/** Two rows of products that a finger moves sideways. */
export function ProductShelf({ products, surfaceClassName }: ProductShelfProps) {
  const desktopRowsClass = products.length >= 10 ? "lg:grid-rows-2" : "lg:grid-rows-1";
  // Five columns fill the row; with more products a part of the next one shows that the shelf goes on.
  const desktopColumnsClass = products.length > 10 || (products.length > 5 && products.length < 10)
    ? "lg:auto-cols-[calc((100%-5rem)/5.2)]"
    : "lg:auto-cols-[calc((100%-4rem)/5)]";

  return (
    <div
      className={`grid snap-x snap-mandatory grid-flow-col grid-rows-2 gap-3 overflow-x-auto px-4 pb-0 scroll-px-4 scrollbar-none auto-cols-[calc((100%-1.5rem)/2.5)] sm:auto-cols-[calc((100%-2rem)/2.8)] sm:px-6 sm:scroll-px-6 md:auto-cols-[calc((100%-3rem)/3.2)] md:gap-4 ${desktopRowsClass} ${desktopColumnsClass} [&>*]:snap-start`}
    >
      {products.map((product) => (
        <ProductCard key={String(product.id)} product={product} surfaceClassName={surfaceClassName} />
      ))}
    </div>
  );
}
