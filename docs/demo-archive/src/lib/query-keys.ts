import type { ProductsQueryParams } from '@/lib/api'

/**
 * Centralized TanStack Query key factory for deterministic caching and invalidation.
 */
export const queryKeys = {
  auth: {
    me: ['auth', 'me'] as const,
  },
  products: {
    all: ['products'] as const,
    list: (params: ProductsQueryParams = {}) =>
      ['products', 'list', params] as const,
    detail: (slug: string) => ['products', 'detail', slug] as const,
  },
  cart: {
    all: ['cart'] as const,
  },
  addresses: {
    all: ['addresses'] as const,
  },
  orders: {
    all: ['orders'] as const,
  },
  profile: {
    all: ['profile'] as const,
  },
  wishlist: {
    all: ['wishlist'] as const,
  },
  stockAlerts: {
    all: ['stock-alerts'] as const,
  },
  reviews: {
    all: ['reviews'] as const,
  },
} as const
