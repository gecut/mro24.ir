import { reviewEntity } from "@repo/schema";
import * as z from "zod";

import { isoTimestampSchema } from "../../shared/lib/index";

/** An approved review as everybody reads it. */
export const reviewProjectionSchema = z.object({
  authorName: z.string().min(1),
  body: z.string().min(1),
  city: z.string().nullable(),
  createdAt: isoTimestampSchema,
  id: reviewEntity.idSchema,
  /** True for the review of an order; the form of the home page asks nobody for one. */
  isBuyer: z.boolean(),
  rating: reviewEntity.fields.rating.schema,
});

/** A review as the customer who wrote it reads it, with the decision of staff. */
export const ownReviewSchema = reviewProjectionSchema.pick({ body: true, createdAt: true, id: true, rating: true, }).extend({
  status: reviewEntity.fields.status.schema,
});

export type OwnReview = z.infer<typeof ownReviewSchema>;
