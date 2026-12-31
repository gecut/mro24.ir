import { customerEntity, orderEntity, orderReviewInput, productEntity, reviewEntity, siteReviewInput } from "@repo/schema";
import * as z from "zod";

import { type CMSOperationsTree, operation } from "@nexload-sdk/payload-operations/contract";

import { commerceOperationErrors, pageNumberSchema } from "../../shared/lib/index";
import { ownReviewSchema, reviewProjectionSchema } from "./projection.schema";

const decisionSchema = z.enum([
  "approved",
  "rejected"
]);

export const reviewsCmsContract = {
  /** The approved reviews of the orders that hold the product, newest first. */
  listForProduct: operation({
    input: z.object({
      page: pageNumberSchema,
      pageSize: z.number().int()
        .min(1)
        .max(20)
        .default(10),
      productId: productEntity.idSchema,
    }),
    output: z.object({
      items: z.array(reviewProjectionSchema),
      page: z.number().int()
        .positive(),
      totalItems: z.number().int()
        .nonnegative(),
      totalPages: z.number().int()
        .nonnegative(),
    }),
  }),
  moderate: operation({
    errors: commerceOperationErrors,
    input: z.object({ reviewId: reviewEntity.idSchema, status: decisionSchema, }),
    output: z.object({ reviewId: reviewEntity.idSchema, status: decisionSchema, }),
  }),
  submitForOrder: operation({
    errors: commerceOperationErrors,
    input: orderReviewInput.extend({ customerId: customerEntity.idSchema, orderId: orderEntity.idSchema, }),
    output: ownReviewSchema,
  }),
  submitForShop: operation({
    errors: commerceOperationErrors,
    input: siteReviewInput,
    output: z.object({ received: z.literal(true), }),
  }),
} as const satisfies CMSOperationsTree;
