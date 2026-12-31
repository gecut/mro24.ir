import type { Review } from "../../generated/payload-types";

/** A review as everybody reads it: no account and no order leaves the CMS. */
export function toPublicReview({ authorName, body, city, createdAt, id, rating, source, }: Review) {
  return { authorName, body, city: city || null, createdAt, id, isBuyer: source === "order", rating, };
}

/** A review as its writer reads it in the order. */
export function toOwnReview({ body, createdAt, id, rating, status, }: Review) {
  return { body, createdAt, id, rating, status: status ?? "pending", };
}
