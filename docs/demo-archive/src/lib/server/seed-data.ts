import { ARTICLES } from '@/data/articles'
import { HOME_TESTIMONIALS, type CustomerReview } from '@/data/home'
import {
  BRANDS,
  CATEGORIES,
  PRODUCTS,
  PRODUCT_REVIEWS,
} from '@/data/products'
import {
  MOCK_ADDRESSES,
  MOCK_CART_ITEMS,
  MOCK_ORDERS,
  MOCK_USER,
  MOCK_WISHLIST_IDS,
  SHIPPING_METHODS,
} from '@/data/user'
import type { StoredCartItem } from '@/lib/cart-records'
import { normalizeIranPhone } from '@/lib/phone'
import { hashPassword } from '@/lib/server/password'
import type { Article } from '@/types/article'
import type { OtpPurpose } from '@/types/auth'
import type { ShippingMethod } from '@/types/cart'
import type { Order } from '@/types/order'
import type { BrandRef, Category, Product, ProductReview } from '@/types/product'
import type { Address } from '@/types/user'

export type { StoredCartItem }

export interface ContactMessage {
  id: string
  name: string
  phone: string
  message: string
  createdAt: string
}

export interface StoredUserRecord {
  id: string
  phone: string
  fullName: string
  email?: string
  passwordHash?: string
  createdAt: string
  addresses: Address[]
  selectedAddressId: string
  cart: StoredCartItem[]
  wishlistIds: string[]
  stockAlertIds: string[]
  orders: Order[]
}

export interface StoredSession {
  id: string
  userId: string
  token: string
  createdAt: string
  expiresAt: string
  revoked?: boolean
}

export interface StoredOtpChallenge {
  phone: string
  purpose: OtpPurpose
  code: string
  createdAt: string
  expiresAt: string
  resendAvailableAt: string
  attempts: number
  verifiedAt?: string
}

export interface StoreDatabase {
  meta: {
    seededAt: string
    version: number
  }
  categories: Category[]
  brands: BrandRef[]
  products: Product[]
  productReviews: ProductReview[]
  testimonials: CustomerReview[]
  articles: Article[]
  shippingMethods: ShippingMethod[]
  users: StoredUserRecord[]
  sessions: StoredSession[]
  otpChallenges: StoredOtpChallenge[]
  contactMessages: ContactMessage[]
}

export const DEMO_USER_PASSWORD = '123456'

/**
 * Builds the canonical initial JSON database snapshot from the static TypeScript seed files.
 */
export function buildSeedDatabase(): StoreDatabase {
  const now = new Date().toISOString()
  const primaryPhone = normalizeIranPhone(MOCK_USER.phone)

  const seededUser: StoredUserRecord = {
    id: MOCK_USER.id,
    phone: primaryPhone,
    fullName: MOCK_USER.fullName,
    email: MOCK_USER.email,
    passwordHash: hashPassword(DEMO_USER_PASSWORD),
    createdAt: now,
    addresses: MOCK_ADDRESSES.map((addr) => ({
      ...addr,
      phone: normalizeIranPhone(addr.phone) || primaryPhone,
    })),
    selectedAddressId: MOCK_ADDRESSES[0]?.id ?? '',
    cart: MOCK_CART_ITEMS.slice(0, 1).map((item) => ({
      productId: item.product.id,
      variantId: item.variantId,
      quantity: 1,
    })),
    wishlistIds: [...MOCK_WISHLIST_IDS],
    stockAlertIds: [],
    orders: MOCK_ORDERS.map((order) => ({
      ...order,
      items: order.items.map((line) => ({ ...line })),
    })),
  }

  return {
    meta: {
      seededAt: now,
      version: 2,
    },
    categories: CATEGORIES,
    brands: BRANDS,
    products: PRODUCTS,
    productReviews: PRODUCT_REVIEWS,
    testimonials: HOME_TESTIMONIALS,
    articles: ARTICLES,
    shippingMethods: SHIPPING_METHODS,
    users: [seededUser],
    sessions: [],
    otpChallenges: [],
    contactMessages: [],
  }
}
