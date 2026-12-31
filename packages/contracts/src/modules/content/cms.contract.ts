import { articleEntity } from "@repo/schema/content/article";
import { articleCategoryEntity } from "@repo/schema/content/article-category";
import { faqEntity } from "@repo/schema/content/faq";
import { legalPageFields, legalPageKeys } from "@repo/schema/content/legal-pages";
import * as z from "zod";

import { type CMSOperationsTree, operation } from "@nexload-sdk/payload-operations/contract";

import { commerceOperationErrors, pageNumberSchema, pageSizeSchema } from "../../shared/lib/index";
import { categoryProjectionSchema, productCardSchema, productOfferSchema } from "../catalog/index";
import { reviewProjectionSchema } from "../reviews/index";
import {
  articleCardProjectionSchema,
  articleCategoryProjectionSchema,
  articleDetailProjectionSchema,
  contactInfoProjectionSchema,
  homePageProjectionSchema
} from "./projection.schema";

const trustBadgeSchema = z.object({
  code: z.string().min(1),
  id: z.string().min(1),
}).nullable();

const articleSortSchema = z.enum(["newest", "popular"]);

const legalPageKeySchema = z.enum(legalPageKeys);

export const contentCmsContract = {
  getArticle: operation({
    errors: commerceOperationErrors,
    input: z.object({ slug: articleEntity.fields.slug.schema, }),
    output: articleDetailProjectionSchema,
  }),
  getLanding: operation({
    errors: commerceOperationErrors,
    input: z.object({
      /** The signed token of the panel preview: with it the answer is the draft; a bad or old one is `FORBIDDEN`. */
      previewToken: z.string().min(1)
        .max(1_000)
        .optional(),
    }),
    output: z.object({
      /** The published products that sold most in the last 30 days; empty while none was sold. */
      bestSellers: z.array(productCardSchema),
      categories: z.array(categoryProjectionSchema),
      faqs: z.array(z.object({
        answer: faqEntity.fields.answer.schema,
        id: faqEntity.idSchema,
        question: faqEntity.fields.question.schema,
      })),
      /** The first top-level category with products and its newest ones: the shelf that is open at the start. */
      firstShelf: z.object({ categorySlug: z.string().min(1), products: z.array(productCardSchema), totalItems: z.number().int()
        .nonnegative(), }).nullable(),
      home: homePageProjectionSchema,
      latestArticles: z.array(articleCardProjectionSchema),
      /** The products in stock with a sale that runs now, the one that ends first in front. */
      offers: z.array(productOfferSchema),
      /** The approved reviews that staff chose for the home page, newest first. */
      testimonials: z.array(reviewProjectionSchema),
    }),
  }),
  getLegalPage: operation({
    errors: commerceOperationErrors,
    input: z.object({ key: legalPageKeySchema, }),
    output: z.object({
      content: legalPageFields.content.schema,
      key: legalPageKeySchema,
      seoDescription: legalPageFields.seoDescription.schema,
      seoTitle: legalPageFields.seoTitle.schema,
      title: legalPageFields.title.schema,
      updatedOn: legalPageFields.updatedOn.schema,
    }),
  }),
  getSiteChrome: operation({
    input: z.object({}),
    output: z.object({
      categories: z.array(categoryProjectionSchema.pick({ id: true, image: true, parentId: true, slug: true, title: true, })),
      legalLinks: z.array(z.object({
        key: legalPageKeySchema,
        title: legalPageFields.title.schema,
      })),
      contactInfo: contactInfoProjectionSchema,
      storeName: z.string().min(1),
      trust: z.object({
        enamad: trustBadgeSchema,
        samandehi: trustBadgeSchema,
      }),
    }),
  }),
  listArticleCategories: operation({
    input: z.object({}),
    output: z.array(articleCategoryProjectionSchema),
  }),
  listArticles: operation({
    input: z.object({
      categorySlug: articleCategoryEntity.fields.slug.schema.optional(),
      page: pageNumberSchema,
      pageSize: pageSizeSchema,
      query: z.string().trim()
        .max(200)
        .optional(),
      /** `popular`: the chosen articles first, then the newest. */
      sort: articleSortSchema.default("newest"),
    }),
    output: z.object({
      items: z.array(articleCardProjectionSchema),
      page: z.number().int()
        .positive(),
      pageSize: z.number().int()
        .positive(),
      totalItems: z.number().int()
        .nonnegative(),
      totalPages: z.number().int()
        .nonnegative(),
    }),
  }),
} as const satisfies CMSOperationsTree;
