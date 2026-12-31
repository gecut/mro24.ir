import type { Payload } from "payload";

import { relationId } from "@/shared/lib";

import type { StoredProduct } from "./plan";

/** The products of the shop by the code of the warehouse, and every link that is taken. */
export async function loadStoredProducts(payload: Payload): Promise<{ products: Map<string, StoredProduct>; slugs: string[] }> {
  const everything = { depth: 0, overrideAccess: true, pagination: false, } as const;
  const [{ docs: products }, { docs: variants }] = await Promise.all([
    payload.find({ collection: "products", ...everything, joins: false, select: { slug: true, source: true, status: true, }, }),
    payload.find({
      collection: "product-variants",
      ...everything,
      select: { active: true, barcodes: true, price: true, product: true, salePrice: true, sku: true, stockQuantity: true, },
    }),
  ]);
  const productOf = new Map(products.map((product) => [product.id, product]));
  const models = Map.groupBy(variants, ({ product }) => relationId(product));

  return {
    products: new Map(variants.map((variant) => {
      const productId = relationId(variant.product);
      const product = productOf.get(productId);
      const { group, name, unit } = product?.source ?? {};

      return [variant.sku, {
        active: variant.active ?? true,
        barcodes: variant.barcodes ?? [],
        hasOtherModels: (models.get(productId)?.length ?? 0) > 1,
        price: variant.price,
        productId,
        salePrice: variant.salePrice ?? null,
        sku: variant.sku,
        // Only an import writes it, so without it staff made the product.
        source: name == null ? null : { group: group ?? "", name, unit: unit ?? "", },
        status: product?.status ?? "draft",
        stockQuantity: variant.stockQuantity ?? 0,
        variantId: variant.id,
      }];
    })),
    slugs: products.map(({ slug }) => slug),
  };
}
