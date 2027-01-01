import type { PayloadRequest } from "payload";

import { relationId } from "@/shared/lib";

/** The links of the categories of each product. They stand in `product-categories`, not in the product. */
export async function readProductCategories(req: PayloadRequest, ids: number[]): Promise<Map<number, string[]>> {
  const { docs } = await req.payload.find({
    collection: "product-categories",
    depth: 1,
    overrideAccess: false,
    pagination: false,
    req,
    select: { category: true, product: true, },
    where: { product: { in: ids, }, },
  });
  const links = new Map(ids.map((id) => [id, [] as string[]]));

  for (const { category, product } of docs) {
    if (typeof category === "object") links.get(relationId(product))?.push(category.slug);
  }

  return links;
}

/** Files the product in exactly these categories. A link that stays is not touched, so it keeps its order. */
export async function writeProductCategories(req: PayloadRequest, product: number, categories: number[]): Promise<void> {
  const collection = "product-categories";
  const { docs } = await req.payload.find({
    collection,
    depth: 0,
    overrideAccess: false,
    pagination: false,
    req,
    where: { product: { equals: product, }, },
  });
  const stored = new Map(docs.map(({ category, id }) => [relationId(category), id]));

  for (const [category, id] of stored) {
    if (!categories.includes(category)) await req.payload.delete({ collection, id, overrideAccess: false, req, });
  }
  for (const category of categories) {
    if (!stored.has(category)) {
      await req.payload.create({ collection, data: { category, product, }, overrideAccess: false, req, });
    }
  }
}
