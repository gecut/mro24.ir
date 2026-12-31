import { oc } from "@orpc/contract";
import { orderEntity, orderReviewInput, productEntity, siteReviewInput } from "@repo/schema";
import * as z from "zod";

import { pageInputSchema } from "../../shared/lib/index";
import { ownReviewSchema, reviewProjectionSchema } from "./projection.schema";

/**
 * The public reviews page input. It matches the cms `reviews.listForProduct`
 * bounds (max 20, default 10), so a valid public request is never rejected by
 * the cms call it forwards to.
 */
const reviewsPageInputSchema = pageInputSchema.extend({
  pageSize: z.coerce.number().int()
    .min(1)
    .max(20)
    .default(10),
});

export const reviewsApiContract = {
  list: oc.route({ method: "GET", path: "/products/{productId}/reviews", })
    .input(reviewsPageInputSchema.extend({ productId: productEntity.idSchema, }))
    .output(z.object({
      items: z.array(reviewProjectionSchema),
      page: z.number().int()
        .positive(),
      totalItems: z.number().int()
        .nonnegative(),
      totalPages: z.number().int()
        .nonnegative(),
    })),
  /** The review of one of the customer's own orders. */
  submitForOrder: oc.route({ method: "POST", path: "/orders/{orderId}/reviews", })
    .input(orderReviewInput.extend({ orderId: orderEntity.idSchema, }))
    .output(ownReviewSchema),
  /** The form of the home page: nobody has to sign in. */
  submitForShop: oc.route({ method: "POST", path: "/reviews", })
    .input(siteReviewInput)
    .output(z.object({ received: z.literal(true), })),
};
