export type StorageType = 'ambient' | 'refrigerated' | 'frozen'

export type SellingType = 'unit' | 'weight'

export interface ProductMedia {
  id: string
  url: string
  alt: string
  isPrimary?: boolean
}

export interface ProductSellingUnit {
  type: SellingType
  step: number
  minQty: number
  maxQtyPerOrder?: number
}

export interface ProductVariantPricing {
  basePrice: number
  salePrice: number
  discountPercent?: number
  flashOfferEndsAt?: string
}

export interface ProductVariantInventory {
  stock: number
  reserved: number
  isAvailable: boolean
}

export interface ProductVariant {
  id: string
  sku: string
  barcode?: string
  /** برچسب خالص وزن یا حجم محصول (مانند «۱.۵ لیتر» یا «۹۰۰ گرم») */
  label: string
  weightGrams?: number
  volumeMl?: number
  sellingUnit: ProductSellingUnit
  pricing: ProductVariantPricing
  inventory: ProductVariantInventory
}

export interface BrandRef {
  id: string
  slug: string
  name: string
}

export interface CategoryRef {
  id: string
  slug: string
  name: string
  parentId?: string | null
}

export interface Category extends CategoryRef {
  imageUrl: string
}

export interface ProductLogistics {
  storageType: StorageType
  requiresColdChain: boolean
}

export interface ProductStats {
  ratingAverage: number
  ratingCount: number
  soldCountRecent: number
}

export interface ProductFlags {
  isFeatured?: boolean
  isBestSeller?: boolean
  isFlashOffer?: boolean
}

export interface ProductReview {
  id: string
  productId: string
  author: string
  rating: number
  date: string
  comment: string
}

export interface Product {
  id: string
  slug: string
  title: string
  shortDescription?: string
  description?: string

  brand: BrandRef
  categories: CategoryRef[]
  tags: string[]

  logistics: ProductLogistics
  media: ProductMedia[]
  variants: ProductVariant[]
  defaultVariantId: string

  stats: ProductStats
  flags: ProductFlags

  isActive: boolean
  updatedAt: string
}

export type ProductSortOption =
  | 'newest'
  | 'popular'
  | 'bestseller'
  | 'price-asc'
  | 'price-desc'
