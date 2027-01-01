import { CACHE_TAGS } from "@repo/contracts/cache-tags";
import "server-only";
import { cacheLife, cacheTag } from "next/cache";

import { cms } from "@/shared/lib/server";

import type { PublicReview } from "./_api.types";

/** The most that the CMS gives at once. */
const shownReviews = 20;

/** The newest approved reviews of a product. A failure propagates, so that the product page keeps its last good version. */
export async function loadProductReviews(productId: number | string): Promise<PublicReview[]> {
  "use cache";

  cacheLife("catalog");
  cacheTag(CACHE_TAGS.storefront, CACHE_TAGS.reviews(productId));

  return (await cms.operations.reviews.listForProduct({ page: 1, pageSize: shownReviews, productId })).items;
}
