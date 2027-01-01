import type { WarehouseProduct } from "./product";

/** What the shop holds about one code of the warehouse. */
export type StoredProduct = {
  active: boolean
  barcodes: string[]
  /** Other models hang on the same product, so the row of one of them does not describe the product. */
  hasOtherModels: boolean
  price: number
  productId: number
  salePrice: null | number
  sku: string
  source: { group: string; name: string; unit: string } | null
  status: "draft" | "published" | "retired"
  stockQuantity: number
  variantId: number
};

export type ProductUpdate = {
  product: WarehouseProduct
  stored: StoredProduct
  /** Only what changes. */
  variant: { active?: true; barcodes?: string[]; price?: number }
  writesSource: boolean
};

export type ImportPlan = {
  creates: { product: WarehouseProduct; slug: string }[]
  /** Products of an earlier import that the file no longer names. They stay as they are. */
  missing: StoredProduct[]
  /** The new price is not above the running or planned sale, so staff must end the sale first. */
  saleConflicts: { price: number; stored: StoredProduct }[]
  unchanged: { product: WarehouseProduct; stored: StoredProduct }[]
  updates: ProductUpdate[]
};

const sameList = (first: readonly string[], second: readonly string[]) => (
  first.length === second.length && first.every((value, index) => value === second[index])
);

/** What a run would write. The key is the code of the warehouse; title, category, brand, photos, sale and status stay. */
export function planImport(
  products: readonly WarehouseProduct[],
  stored: ReadonlyMap<string, StoredProduct>,
  takenSlugs: Iterable<string>,
): ImportPlan {
  const plan: ImportPlan = { creates: [], missing: [], saleConflicts: [], unchanged: [], updates: [], };
  const slugs = new Set(takenSlugs);
  const named = new Set(products.map(({ sku }) => sku));

  for (const product of products) {
    const current = stored.get(product.sku);

    if (current) planUpdate(plan, product, current);
    else {
      const slug = slugs.has(product.slug) ? `${product.slug}-${product.sku}` : product.slug;

      slugs.add(slug);
      plan.creates.push({ product, slug, });
    }
  }
  plan.missing = [...stored.values()].filter(({ sku, source }) => source !== null && !named.has(sku));

  return plan;
}

function planUpdate(plan: ImportPlan, product: WarehouseProduct, stored: StoredProduct): void {
  const isSaleInTheWay = product.price !== null && stored.salePrice !== null && stored.salePrice >= product.price && product.price !== stored.price;

  if (isSaleInTheWay && product.price !== null) plan.saleConflicts.push({ price: product.price, stored, });
  // A price that cannot be right never takes the place of a good one.
  const price = product.price === null || isSaleInTheWay || product.price === stored.price ? undefined : product.price;
  // The model was made without a price and switched off for that; now it has one.
  const isRepaired = price !== undefined && stored.price === 0 && !stored.active;
  const barcodes = product.hasBadBarcode || sameList(product.barcodes, stored.barcodes) ? undefined : product.barcodes;
  const { group, name, unit } = product.source;
  const writesSource = !stored.hasOtherModels
    && !(stored.source?.name === name && stored.source.group === group && stored.source.unit === unit);

  if (price === undefined && barcodes === undefined && !writesSource) {
    plan.unchanged.push({ product, stored, });

    return;
  }
  plan.updates.push({
    product,
    stored,
    variant: {
      ...(isRepaired ? { active: true as const, } : {}),
      ...(barcodes === undefined ? {} : { barcodes, }),
      ...(price === undefined ? {} : { price, }),
    },
    writesSource,
  });
}

/** Whether the local shop may show this row at once. */
export function isPublishable({ category, isWeighed, price }: WarehouseProduct): boolean {
  return category !== null && !isWeighed && price !== null;
}
