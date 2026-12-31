import {
  cms,
  consumeRateLimit,
  customerCmsOptions,
  protectedProcedures,
  publicProcedures,
  requestClientIdentity
} from "@/shared/lib";

export const reviewRouter = {
  list: publicProcedures.reviews.list.handler(({ input, }) => cms.operations.reviews.listForProduct(input)),
  submitForOrder: protectedProcedures.reviews.submitForOrder.handler(({ context, input, }) => cms.operations.reviews.submitForOrder(
    { customerId: context.session.userId, ...input, }, customerCmsOptions(context)
  )),
  // Nobody signs in for this form, so the address of the sender is the only limit.
  submitForShop: publicProcedures.reviews.submitForShop.handler(({ context, errors, input, }) => {
    if (!consumeRateLimit(
      `shop-review:${requestClientIdentity(context)}`, 5, 60 * 60_000
    )) {
      throw errors.RATE_LIMITED();
    }

    return cms.operations.reviews.submitForShop(input);
  }),
};
