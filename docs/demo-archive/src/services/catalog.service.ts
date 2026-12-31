import {
  BRANDS,
  CATEGORIES,
  PRODUCTS,
  PRODUCT_REVIEWS,
} from '@/data/products'
import {
  getDefaultVariant,
  hasProductCategory,
  isVariantAvailable,
} from '@/lib/product'
import type {
  BrandRef,
  Category,
  Product,
  ProductReview,
  ProductSortOption,
} from '@/types/product'

export interface GetProductsParams {
  categorySlug?: string
  brand?: string
  sort?: ProductSortOption
  query?: string
}

export function getCategories(): Category[] {
  return CATEGORIES
}

export function getBrands(): BrandRef[] {
  return BRANDS
}

function getActiveProducts(): Product[] {
  return PRODUCTS.filter((product) => product.isActive)
}

export function getFlashOfferProducts(limit = 4): Product[] {
  return getActiveProducts()
    .filter((product) => product.flags.isFlashOffer)
    .slice(0, limit)
}

export function getBestSellerProducts(limit = 4): Product[] {
  return getActiveProducts()
    .filter((product) => product.flags.isBestSeller)
    .sort((a, b) => b.stats.soldCountRecent - a.stats.soldCountRecent)
    .slice(0, limit)
}

export function getFeaturedProducts(limit = 4): Product[] {
  return getActiveProducts()
    .filter((product) => product.flags.isFeatured)
    .slice(0, limit)
}

export function getProducts(params: GetProductsParams = {}): Product[] {
  const { categorySlug, brand, sort = 'newest', query } = params

  let filtered = getActiveProducts()

  if (categorySlug && categorySlug !== 'all') {
    filtered = filtered.filter((p) => hasProductCategory(p, categorySlug))
  }

  if (brand && brand !== 'all') {
    filtered = filtered.filter(
      (p) =>
        p.brand.slug === brand ||
        p.brand.id === brand ||
        p.brand.name === brand,
    )
  }

  if (query && query.trim().length > 0) {
    const normalized = query.trim().toLowerCase()
    filtered = filtered.filter(
      (p) =>
        p.title.toLowerCase().includes(normalized) ||
        p.brand.name.toLowerCase().includes(normalized) ||
        (p.shortDescription?.toLowerCase().includes(normalized) ?? false) ||
        p.categories.some((c) => c.name.toLowerCase().includes(normalized)) ||
        p.tags.some((t) => t.toLowerCase().includes(normalized)),
    )
  }

  switch (sort) {
    case 'price-asc':
      filtered.sort(
        (a, b) =>
          getDefaultVariant(a).pricing.salePrice -
          getDefaultVariant(b).pricing.salePrice,
      )
      break
    case 'price-desc':
      filtered.sort(
        (a, b) =>
          getDefaultVariant(b).pricing.salePrice -
          getDefaultVariant(a).pricing.salePrice,
      )
      break
    case 'bestseller':
      filtered.sort(
        (a, b) => b.stats.soldCountRecent - a.stats.soldCountRecent,
      )
      break
    case 'popular':
      filtered.sort(
        (a, b) =>
          b.stats.ratingAverage * b.stats.ratingCount -
          a.stats.ratingAverage * a.stats.ratingCount,
      )
      break
    case 'newest':
    default:
      break
  }

  return filtered
}

export function getProductBySlug(slug: string): Product | undefined {
  return getActiveProducts().find((product) => product.slug === slug)
}

export function getProductReviews(productId: string): ProductReview[] {
  return PRODUCT_REVIEWS.filter((review) => review.productId === productId)
}

export function getRelatedProducts(productId: string, limit = 4): Product[] {
  const active = getActiveProducts()
  const current = active.find((p) => p.id === productId)
  const candidates = active.filter(
    (p) => p.id !== productId && isVariantAvailable(getDefaultVariant(p)),
  )

  if (!current) {
    return candidates.slice(0, limit)
  }

  const currentCatIds = new Set(current.categories.map((c) => c.id))
  const sameCategory = candidates.filter((p) =>
    p.categories.some((c) => currentCatIds.has(c.id)),
  )
  const others = candidates.filter(
    (p) => !p.categories.some((c) => currentCatIds.has(c.id)),
  )

  return [...sameCategory, ...others].slice(0, limit)
}

export function getCheckoutSuggestions(
  cartProductIds: string[],
  limit = 4,
): Product[] {
  const idSet = new Set(cartProductIds)
  return getActiveProducts()
    .filter(
      (p) => !idSet.has(p.id) && isVariantAvailable(getDefaultVariant(p)),
    )
    .slice(0, limit)
}
