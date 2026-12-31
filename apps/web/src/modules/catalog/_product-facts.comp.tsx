import { cn } from "@heroui/styles";

import { formatNumber } from "@/shared/lib";

import type { AwaitedProduct } from "./awaited.types";

export type ProductFactsProps = {
  /** Of each tile: it stands on the white sheet or on the white box of the page. */
  className: string;
  product: AwaitedProduct;
};

type Fact = { isBrand?: boolean; name: string; value: string };

/** What can be said about the product, and nothing for what is unknown. */
function factsOf(product: AwaitedProduct): Fact[] {
  const offered = product.variants.filter(({ active }) => active);
  const [only] = offered.length === 1 ? offered : [];
  const category = product.categories.map(({ title }) => title).join("، ");
  const stock = !product.inStock ? "ناموجود" : only ? `${formatNumber(only.stockQuantity)} عدد` : "موجود";

  return [
    ...(category === "" ? [] : [{ name: "دسته‌بندی", value: category }]),
    ...(product.brand ? [{ isBrand: true, name: "برند", value: product.brand.title }] : []),
    ...(only ? [{ name: "حجم / وزن", value: only.title }] : []),
    { name: "موجودی", value: stock },
  ];
}

/** Category, brand, size and stock as tiles, two in a row; a last one alone takes the whole row. */
export function ProductFacts({ className, product }: ProductFactsProps) {
  return (
    <dl className="grid grid-cols-2 gap-2">
      {factsOf(product).map(({ isBrand, name, value }) => (
        <div key={name} className={cn("rounded-card min-w-0 px-3 py-2.5 last:odd:col-span-2", className)}>
          <dt className="type-label text-muted font-normal">{name}</dt>
          <dd className={cn("type-caption mt-0.5 truncate font-semibold", isBrand && "text-accent")}>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
