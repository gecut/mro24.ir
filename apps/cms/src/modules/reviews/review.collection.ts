import type {
  Access,
  CollectionAfterChangeHook,
  CollectionAfterDeleteHook,
  CollectionBeforeChangeHook,
  CollectionConfig,
  PayloadRequest,
} from "payload";

import { reviewEntity } from "@repo/schema/reviews/review";

import { revalidator, reviewTags } from "@/modules/integration";
import {
  isAdmin,
  isService,
  isStaff,
  nobody,
  publishedOrStaff,
  relationId,
  serverOnlyField,
  staffOnly,
  staffOnlyField,
} from "@/shared/lib";
import { payloadFields } from "@nexload-sdk/payload-schema/payload";

import type { Review } from "../../generated/payload-types";

import { reviewedProductIds } from "./_reviewed-products.service";

const createReview: Access = ({ req, }) => isAdmin(req.user) || isService(req.user, "commerce:write");

/** Nobody but staff decides that a review is shown. */
const startUnread: CollectionBeforeChangeHook<Review> = ({ data, operation, req, }) => (
  operation === "create" && !isStaff(req.user) ? { ...data, showOnHome: false, status: "pending" as const, } : data
);

const isShown = (review: Partial<Review> | undefined) => review?.status === "approved";

/** Clears what shows the review: the home page and the products of its order. */
async function clearPagesOf(req: PayloadRequest, { order, }: Review): Promise<void> {
  revalidator.enqueue(req, { tags: reviewTags(order == null ? [] : await reviewedProductIds(req, relationId(order))), });
}

/** An unread review is on no page. */
const clearReviewPages: CollectionAfterChangeHook<Review> = async ({ context, doc, previousDoc, req, }) => {
  if (context.skipRevalidate || (!isShown(doc) && !isShown(previousDoc))) return doc;
  await clearPagesOf(req, doc);

  return doc;
};

const clearDeletedReview: CollectionAfterDeleteHook<Review> = async ({ context, doc, req, }) => {
  if (!context.skipRevalidate && isShown(doc)) await clearPagesOf(req, doc);

  return doc;
};

/** Where a review comes from and what the customer gave are facts; staff decide only whether and where it is shown. */
const FACTS = ["source", "customer", "order", "rating"];
const DECISIONS = ["status", "moderatedBy", "moderatedAt", "showOnHome"];

const fields = payloadFields(reviewEntity).all();

for (const field of fields) {
  if (!("name" in field)) continue;
  const access = "access" in field ? field.access : undefined;

  if (FACTS.includes(field.name)) Object.assign(field, { access: { ...access, update: serverOnlyField, }, });
  if (DECISIONS.includes(field.name)) {
    Object.assign(field, { access: { ...access, create: staffOnlyField, update: staffOnlyField, }, });
  }
}

export const Reviews: CollectionConfig = {
  slug: "reviews",
  labels: { plural: "نظرات مشتریان", singular: "نظر", },
  defaultSort: "-createdAt",
  access: {
    create: createReview,
    delete: nobody,
    read: publishedOrStaff("status", "approved"),
    update: staffOnly,
  },
  admin: {
    description: "نظر مشتریان درباره سفارش‌ها و فروشگاه. نظر «تأییدشده» سفارش در صفحه کالاهای همان سفارش دیده می‌شود. برای "
      + "صفحه اصلی، «نمایش در صفحه اصلی» را هم روشن کنید.",
    useAsTitle: "authorName",
  },
  fields,
  hooks: { afterChange: [clearReviewPages], afterDelete: [clearDeletedReview], beforeChange: [startUnread], },
};
