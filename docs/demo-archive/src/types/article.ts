export type ArticleDisplayVariant = 'card' | 'list'

export interface Article {
  id: string
  slug: string
  title: string
  excerpt: string
  content: string[]
  category: string
  author: string
  publishedAt: string
  readingMinutes: number
  imageUrl: string
  imageAlt: string
  tags: string[]
  isFeatured: boolean
}
