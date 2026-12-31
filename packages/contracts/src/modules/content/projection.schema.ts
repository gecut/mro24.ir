import { staffEntity } from "@repo/schema/auth/staff";
import { articleEntity } from "@repo/schema/content/article";
import { articleCategoryEntity } from "@repo/schema/content/article-category";
import * as z from "zod";

import { mediaProjectionSchema } from "../catalog/index";

/** The contact details of the shop; one that staff left empty is null and is not drawn. */
export const contactInfoProjectionSchema = z.object({
  address: z.string().nullable(),
  email: z.string().nullable(),
  hours: z.string().nullable(),
  mobile: z.string().nullable(),
  phone: z.string().nullable(),
  /** The green panel of the contact page; null without a title. */
  promo: z.object({ text: z.string().nullable(), title: z.string().min(1), }).nullable(),
});

export const articleCategoryProjectionSchema = z.object({
  description: articleCategoryEntity.fields.description.schema,
  id: articleCategoryEntity.idSchema,
  slug: articleCategoryEntity.fields.slug.schema,
  title: articleCategoryEntity.fields.title.schema,
});

export const articleCardProjectionSchema = z.object({
  category: articleCategoryProjectionSchema,
  excerpt: articleEntity.fields.excerpt.schema,
  featured: z.boolean(),
  featuredImage: mediaProjectionSchema.nullable(),
  id: articleEntity.idSchema,
  publishedAt: articleEntity.fields.publishedAt.schema,
  /** Counted from the text; at least one. */
  readingMinutes: z.number().int()
    .positive(),
  slug: articleEntity.fields.slug.schema,
  title: articleEntity.fields.title.schema,
});

export const articleDetailProjectionSchema = articleCardProjectionSchema.extend({
  author: z.object({
    displayName: z.string().trim()
      .min(1),
    id: staffEntity.idSchema,
  }).nullable(),
  content: articleEntity.fields.content.schema,
  hashtags: z.array(z.string().min(1)),
  seoDescription: articleEntity.fields.seoDescription.schema,
  seoTitle: articleEntity.fields.seoTitle.schema,
});

export const heroSlideProjectionSchema = z.object({
  alt: z.string().min(1),
  image: mediaProjectionSchema,
  link: z.string().nullable(),
});

export const homePageProjectionSchema = z.object({
  /** The sentence of the coloured band; null hides the band. */
  bandText: z.string().nullable(),
  /** The banners of the page, in their order. */
  slides: z.array(heroSlideProjectionSchema),
});
