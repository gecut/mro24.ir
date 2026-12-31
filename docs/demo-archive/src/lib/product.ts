import type {
  CategoryRef,
  Product,
  ProductMedia,
  ProductVariant,
} from '@/types/product'

export const DEFAULT_FLASH_OFFER_SECONDS = 5 * 3600 + 42 * 60 + 18

export function getDefaultVariant(product: Product): ProductVariant {
  return (
    product.variants.find((variant) => variant.id === product.defaultVariantId) ??
    product.variants[0]
  )
}

export function getVariantById(
  product: Product,
  variantId?: string,
): ProductVariant {
  if (!variantId) {
    return getDefaultVariant(product)
  }
  return (
    product.variants.find((variant) => variant.id === variantId) ??
    getDefaultVariant(product)
  )
}

export function getPrimaryMedia(product: Product): ProductMedia {
  return product.media.find((item) => item.isPrimary) ?? product.media[0]
}

export function getSellableStock(variant: ProductVariant): number {
  return Math.max(0, variant.inventory.stock - variant.inventory.reserved)
}

export function isVariantAvailable(variant: ProductVariant): boolean {
  return variant.inventory.isAvailable && getSellableStock(variant) > 0
}

export function getMaxOrderQuantity(variant: ProductVariant): number {
  const sellableStock = getSellableStock(variant)
  if (variant.sellingUnit.maxQtyPerOrder === undefined) {
    return sellableStock
  }
  return Math.min(sellableStock, variant.sellingUnit.maxQtyPerOrder)
}

export function hasVariantDiscount(variant: ProductVariant): boolean {
  return (
    variant.pricing.basePrice > variant.pricing.salePrice &&
    Boolean(variant.pricing.discountPercent)
  )
}

export function hasProductCategory(
  product: Product,
  categoryIdOrSlug: string,
): boolean {
  return product.categories.some(
    (category) =>
      category.id === categoryIdOrSlug || category.slug === categoryIdOrSlug,
  )
}

export function getPrimaryCategory(product: Product): CategoryRef | undefined {
  return product.categories[0]
}

export function getCartLineKey(productId: string, variantId: string): string {
  return `${productId}:${variantId}`
}

export function normalizeVariantQuantity(
  quantity: number,
  variant: ProductVariant,
): number {
  if (!Number.isFinite(quantity) || quantity <= 0) {
    return 0
  }

  const maxQty = getMaxOrderQuantity(variant)
  if (maxQty <= 0) {
    return 0
  }

  const { step } = variant.sellingUnit
  const safeStep = step > 0 ? step : 1
  const snapped = Math.round(quantity / safeStep) * safeStep
  const clamped = Math.min(maxQty, Math.max(safeStep, snapped))
  return Number(clamped.toFixed(2))
}

const PERSIAN_DIGIT_MAP: Record<string, string> = {
  '۰': '0',
  '۱': '1',
  '۲': '2',
  '۳': '3',
  '۴': '4',
  '۵': '5',
  '۶': '6',
  '۷': '7',
  '۸': '8',
  '۹': '9',
  '٠': '0',
  '١': '1',
  '٢': '2',
  '٣': '3',
  '٤': '4',
  '٥': '5',
  '٦': '6',
  '٧': '7',
  '٨': '8',
  '٩': '9',
}

/**
 * Normalizes Persian/Arabic characters, half-spaces, and digits for reliable search matching.
 */
export function normalizeSearchText(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/ي/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/ة/g, 'ه')
    .replace(/ؤ/g, 'و')
    .replace(/إ|أ|آ/g, 'ا')
    .replace(/\u200c/g, ' ')
    .replace(/[۰-۹٠-٩]/g, (digit) => PERSIAN_DIGIT_MAP[digit] ?? digit)
    .replace(/\s+/g, ' ')
}

/**
 * Filters and ranks products against a Persian/English query across title, brand, categories, tags, and summary.
 */
export function searchProducts(products: Product[], rawQuery: string): Product[] {
  const normalizedQuery = normalizeSearchText(rawQuery)
  if (!normalizedQuery) return products

  const tokens = normalizedQuery.split(' ').filter(Boolean)
  if (tokens.length === 0) return products

  const scored: { product: Product; score: number }[] = []

  for (const product of products) {
    const title = normalizeSearchText(product.title)
    const brand = normalizeSearchText(product.brand.name)
    const categories = product.categories
      .map((category) => normalizeSearchText(category.name))
      .join(' ')
    const tags = product.tags.map((tag) => normalizeSearchText(tag)).join(' ')
    const shortDesc = normalizeSearchText(product.shortDescription ?? '')
    const searchable = `${title} ${brand} ${categories} ${tags} ${shortDesc}`

    const matchesAllTokens = tokens.every((token) => searchable.includes(token))
    if (!matchesAllTokens) continue

    let score = 0
    if (title === normalizedQuery) score += 100
    else if (title.startsWith(normalizedQuery)) score += 70
    else if (title.includes(normalizedQuery)) score += 50
    else if (tokens.every((token) => title.includes(token))) score += 35

    if (brand.includes(normalizedQuery)) score += 25
    if (categories.includes(normalizedQuery)) score += 20
    if (tags.includes(normalizedQuery)) score += 15
    if (isVariantAvailable(getDefaultVariant(product))) score += 5

    scored.push({ product, score })
  }

  return scored
    .sort((a, b) => b.score - a.score)
    .map((entry) => entry.product)
}

export function getEarliestFlashOfferEndAt(
  products: Product[],
): string | undefined {
  let earliestIso: string | undefined
  let earliestMs = Number.POSITIVE_INFINITY

  for (const product of products) {
    if (!product.flags.isFlashOffer) continue
    for (const variant of product.variants) {
      const iso = variant.pricing.flashOfferEndsAt
      if (!iso) continue
      const parsed = Date.parse(iso)
      if (!Number.isNaN(parsed) && parsed < earliestMs) {
        earliestMs = parsed
        earliestIso = iso
      }
    }
  }

  return earliestIso
}

export function computeFlashOfferSecondsLeft(
  flashOfferEndsAt?: string,
  nowMs = Date.now(),
): number {
  if (!flashOfferEndsAt) {
    return DEFAULT_FLASH_OFFER_SECONDS
  }

  const targetMs = Date.parse(flashOfferEndsAt)
  if (Number.isNaN(targetMs)) {
    return DEFAULT_FLASH_OFFER_SECONDS
  }

  const diffSeconds = Math.floor((targetMs - nowMs) / 1000)
  if (diffSeconds > 0) {
    // نمایش تایمر روزانه در بازه حداکثر ۲۴ ساعت برای خوانایی شمارش معکوس
    return diffSeconds % 86400 || 86400
  }

  const daySeconds = 86400
  const modOffset = ((diffSeconds % daySeconds) + daySeconds) % daySeconds
  return modOffset || DEFAULT_FLASH_OFFER_SECONDS
}
