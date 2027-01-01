import { toMedia } from "@/modules/catalog";

import type {
  Article,
  ArticleCategory,
} from "../../generated/payload-types";

import { readingMinutes } from "./_reading-minutes.util";

function populatedCategory(value: Article["category"]): ArticleCategory {
  if (typeof value === "number") {
    throw new TypeError("Article category was not populated.");
  }

  return value;
}

export function articleCategoryProjection(category: ArticleCategory) {
  return {
    description: category.description ?? null,
    id: category.id,
    slug: category.slug,
    title: category.title,
  };
}

export function articleCardProjection(article: Article, requestURL?: string) {
  return {
    category: articleCategoryProjection(populatedCategory(article.category)),
    excerpt: article.excerpt,
    featured: article.featured === true,
    featuredImage: toMedia(article.featuredImage, requestURL),
    id: article.id,
    publishedAt: article.publishedAt ?? null,
    readingMinutes: readingMinutes(article.content),
    slug: article.slug,
    title: article.title,
  };
}

export function articleDetailProjection(article: Article, requestURL?: string) {
  const author = article.author;

  return {
    ...articleCardProjection(article, requestURL),
    author: !author || typeof author === "number"
      ? null
      : {
        displayName: `${author.firstName} ${author.lastName}`.trim(),
        id: author.id,
      },
    content: article.content,
    hashtags: article.hashtags ?? [],
    seoDescription: article.seoDescription ?? null,
    seoTitle: article.seoTitle ?? null,
  };
}
