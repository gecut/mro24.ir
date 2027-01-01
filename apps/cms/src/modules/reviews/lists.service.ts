import type { PayloadRequest } from "payload";

import { toOwnReview, toPublicReview } from "./review.mapper";

/** Two rows that run past each other; more would only make the home page heavier. */
const TESTIMONIAL_LIMIT = 20;

/** The approved reviews that staff chose for the home page. */
export async function readTestimonials(req: PayloadRequest) {
  const { docs, } = await req.payload.find({
    collection: "reviews",
    depth: 0,
    limit: TESTIMONIAL_LIMIT,
    overrideAccess: false,
    pagination: false,
    req,
    sort: ["-createdAt", "-id"],
    where: { showOnHome: { equals: true, }, status: { equals: "approved", }, },
  });

  return docs.map(toPublicReview);
}

/** What the customer said about an order that the caller already gave to this customer. */
export async function readOrderReviews(req: PayloadRequest, orderId: number) {
  const { docs, } = await req.payload.find({
    collection: "reviews",
    depth: 0,
    // The public rule hides an unread review, also from the customer who wrote it.
    overrideAccess: true,
    pagination: false,
    req,
    sort: ["-createdAt", "-id"],
    where: { order: { equals: orderId, }, },
  });

  return docs.map(toOwnReview);
}
