import { sql } from "@payloadcms/db-postgres/drizzle";
import { type cmsOperations } from "@repo/contracts/cms";
import { reviewBounds } from "@repo/schema/reviews/review";

import type { CMSOperationHandlers } from "@nexload-sdk/payload-operations/server";

import { requireCustomer } from "@/modules/auth";
import { isStaff, readPostgres } from "@/shared/lib";
import { withTransaction } from "@nexload-sdk/payload-hooks";

import { toOwnReview, toPublicReview } from "./review.mapper";

type ReviewHandlers = CMSOperationHandlers<typeof cmsOperations>["reviews"];

/** A customer can judge an order once its goods are on the way to the shelf: before that there is nothing to say. */
const REVIEWABLE_STATUSES = ["paid", "processing", "shipped", "delivered"];

export const reviewHandlers: ReviewHandlers = {
  async listForProduct({ input, req, }) {
    // The orders stay inside: the public reads only the reviews that the access rule lets through.
    const orders = await readPostgres<{ id: number }>(req.payload, sql`
      SELECT DISTINCT review.order_id AS id
      FROM reviews AS review
      JOIN order_items AS item ON item.order_id = review.order_id
      WHERE review.status = 'approved' AND item.product_id = ${Number(input.productId)}
    `);
    const result = await req.payload.find({
      collection: "reviews",
      depth: 0,
      limit: input.pageSize,
      overrideAccess: false,
      page: input.page,
      req,
      sort: ["-createdAt", "-id"],
      where: { order: { in: orders.map(({ id, }) => id), }, status: { equals: "approved", }, },
    });

    return {
      items: result.docs.map(toPublicReview),
      page: result.page ?? input.page,
      totalItems: result.totalDocs,
      totalPages: result.totalPages,
    };
  },

  async moderate({ errors, input, req, }) {
    const staff = req.user;

    if (!staff || !isStaff(staff)) throw errors.FORBIDDEN();
    const review = await withTransaction(req, () => req.payload.update({
      collection: "reviews",
      data: {
        moderatedAt: new Date().toISOString(),
        moderatedBy: staff.id,
        status: input.status,
      },
      id: input.reviewId,
      overrideAccess: false,
      req,
      user: req.user,
    }));

    return { reviewId: review.id, status: input.status, };
  },

  async submitForOrder({ errors, input, req, }) {
    const customer = await requireCustomer(req, errors, input.customerId);
    const found = await req.payload.find({
      collection: "orders",
      depth: 0,
      limit: 1,
      overrideAccess: false,
      req,
      where: { customer: { equals: input.customerId, }, id: { equals: input.orderId, }, },
    });
    const order = found.docs[0];

    if (!order) throw errors.NOT_FOUND();
    if (!REVIEWABLE_STATUSES.includes(order.status ?? "")) throw errors.CONFLICT();
    const { totalDocs, } = await req.payload.count({
      collection: "reviews",
      overrideAccess: true,
      req,
      where: { order: { equals: order.id, }, },
    });

    if (totalDocs >= reviewBounds.perOrder.maximum) throw errors.CONFLICT();

    return toOwnReview(await withTransaction(req, () => req.payload.create({
      collection: "reviews",
      data: {
        authorName: [customer.firstName, customer.lastName].filter(Boolean).join(" ")
          .trim() || "مشتری",
        body: input.body,
        customer: customer.id,
        order: order.id,
        rating: input.rating,
        source: "order",
      },
      overrideAccess: false,
      req,
      user: req.user,
    })));
  },

  async submitForShop({ input, req, }) {
    await withTransaction(req, () => req.payload.create({
      collection: "reviews",
      data: {
        authorName: input.authorName,
        body: input.body,
        city: input.city || null,
        rating: input.rating,
        source: "site",
      },
      overrideAccess: false,
      req,
      user: req.user,
    }));

    return { received: true, };
  },
};
