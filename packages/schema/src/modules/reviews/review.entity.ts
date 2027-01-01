import * as z from "zod";

import { defineEntity, field } from "@nexload-sdk/payload-schema";

import { canonicalJalaliDate } from "../fields/index";

const CUSTOMER_WORDS = "متن مشتری است؛ آن را تغییر ندهید.";

/** The buttons of the panel write the decision together with its person and time; a change by hand would record nobody. */
const decision = { readOnly: true, };

export const reviewBounds = {
  authorName: { maxLength: 100, minLength: 1, },
  body: { maxLength: 2_000, minLength: 1, },
  city: { maxLength: 60, },
  /** A customer may add to what they said about an order, but not fill the queue of staff. */
  perOrder: { maximum: 5, },
} as const;

/** One list for what customers say: the form of the home page (`site`) and the review of an order (`order`). */
export const reviewEntity = defineEntity({
  name: "Review",
  fields: {
    source: field.select({
      defaultValue: "site",
      labels: { order: "سفارش", site: "فرم صفحه اصلی", },
      payload: { index: true, label: "از کجا آمده", admin: decision, },
      required: true,
      values: ["order", "site"] as const,
    }),
    authorName: field.text({
      ...reviewBounds.authorName,
      payload: { label: "نام نویسنده", admin: { description: "همین نام در سایت دیده می‌شود.", }, },
      required: true,
      trim: true,
    }),
    city: field.text({ ...reviewBounds.city, nullable: true, payload: { label: "شهر", }, trim: true, }),
    customer: field.relationship({
      nullable: true,
      payload: { index: true, label: "مشتری", admin: decision, },
      relationTo: "customers",
    }),
    order: field.relationship({
      nullable: true,
      payload: { index: true, label: "سفارش", admin: decision, },
      relationTo: "orders",
    }),
    rating: field.number({
      integer: true,
      maximum: 5,
      minimum: 1,
      payload: { label: "امتیاز", },
      required: true,
    }),
    body: field.textarea({
      ...reviewBounds.body,
      payload: { label: "متن نظر", admin: { description: CUSTOMER_WORDS, }, },
      required: true,
      trim: true,
    }),
    status: field.select({
      defaultValue: "pending",
      labels: { approved: "تأییدشده", pending: "در انتظار بررسی", rejected: "ردشده", },
      payload: {
        index: true,
        label: "وضعیت",
        admin: { ...decision, description: "با دکمه «تأیید نظر» یا «رد نظر» عوض می‌شود.", },
      },
      values: [
        "pending",
        "approved",
        "rejected"
      ] as const,
    }),
    showOnHome: field.boolean({
      defaultValue: false,
      payload: {
        index: true,
        label: "نمایش در صفحه اصلی",
        admin: { description: "فقط نظر تأییدشده در بخش «نظرات مشتریان» صفحه اصلی دیده می‌شود.", },
      },
    }),
    moderatedBy: field.relationship({
      nullable: true,
      payload: { label: "بررسی‌کننده", maxDepth: 1, admin: decision, },
      relationTo: "staff",
    }),
    moderatedAt: canonicalJalaliDate(
      "moderatedAt", { nullable: true, overrides: { label: "زمان بررسی", admin: decision, }, }
    ),
  },
});

const reviewWords = { body: reviewEntity.fields.body.schema, rating: reviewEntity.fields.rating.schema, };

/** What a customer says about one of their orders. The name comes from the account. */
export const orderReviewInput = z.object(reviewWords);

/** What a visitor says about the shop. An empty city stays empty; the storefront writes its own words for it. */
export const siteReviewInput = z.object({
  ...reviewWords,
  authorName: reviewEntity.fields.authorName.schema,
  city: z.string().trim()
    .max(reviewBounds.city.maxLength)
    .optional(),
});
