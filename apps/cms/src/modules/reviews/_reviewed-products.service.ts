import type { PayloadRequest } from "payload";

import { relationId } from "@/shared/lib";

/** The products of an order: a review of the order is shown under each of them. */
export async function reviewedProductIds(req: PayloadRequest, orderId: number): Promise<number[]> {
  const items = await req.payload.find({
    collection: "order-items",
    depth: 0,
    // Only ids are read, and whoever changes a review may not read order lines.
    overrideAccess: true,
    pagination: false,
    req,
    select: { product: true, },
    where: { order: { equals: orderId, }, },
  });

  return [...new Set(items.docs.flatMap(({ product, }) => (product == null ? [] : [relationId(product)])))];
}
