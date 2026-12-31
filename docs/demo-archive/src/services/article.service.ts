import { ARTICLES } from '@/data/articles'
import type { Article } from '@/types/article'

export function getArticles(): Article[] {
  return ARTICLES
}

export function getFeaturedArticles(limit = 4): Article[] {
  return ARTICLES.filter((article) => article.isFeatured).slice(0, limit)
}

export function getPopularArticles(limit = 6): Article[] {
  const featured = ARTICLES.filter((article) => article.isFeatured)
  const rest = ARTICLES.filter((article) => !article.isFeatured)
  return [...featured, ...rest].slice(0, limit)
}

export function getArticleCategories(): string[] {
  return Array.from(new Set(ARTICLES.map((article) => article.category)))
}

export function getArticleBySlug(slug: string): Article | undefined {
  return ARTICLES.find((article) => article.slug === slug)
}

export function getRelatedArticles(
  currentArticleId: string,
  limit = 3,
): Article[] {
  return ARTICLES.filter((article) => article.id !== currentArticleId).slice(
    0,
    limit,
  )
}
