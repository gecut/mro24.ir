import type { PayloadRequest } from "payload";

import { relationId } from "@/shared/lib";

/** The goods of each order in one text: «شیر کم‌چرب، یک لیتری (SKU-1) × 2». */
export async function readOrderItems(req: PayloadRequest, ids: number[]): Promise<Map<number, string>> {
  const { docs } = await req.payload.find({
    collection: "order-items",
    depth: 0,
    overrideAccess: false,
    pagination: false,
    req,
    select: { order: true, productSnapshot: true, quantity: true, },
    sort: "id",
    where: { order: { in: ids, }, },
  });
  const lines = new Map<number, string[]>();

  for (const { order, productSnapshot, quantity } of docs) {
    const id = relationId(order);

    lines.set(id, [...lines.get(id) ?? [], `${productSnapshot.title} (${productSnapshot.sku}) × ${quantity}`]);
  }

  return new Map([...lines].map(([id, items]) => [id, items.join("؛ ")]));
}
