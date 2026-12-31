import type { CustomerReview } from '@/data/home'
import type { LocalCartEntry } from '@/lib/cart-storage'
import { handleDemoRequest } from '@/lib/demo/backend'
import { DemoApiError } from '@/lib/demo/error'
import type {
  AuthMeResponse,
  AuthSuccessResponse,
  AuthUser,
  LogoutResponse,
  PasswordLoginPayload,
  RequestOtpPayload,
  RequestOtpResponse,
  ResetPasswordPayload,
  SessionVerifyResponse,
  SetPasswordPayload,
  SetPasswordResponse,
  VerifyOtpPayload,
  VerifyResetOtpPayload,
  VerifyResetOtpResponse,
} from '@/types/auth'
import type { CartItem } from '@/types/cart'
import type { Order, OrderReview } from '@/types/order'
import type {
  BrandRef,
  Category,
  Product,
  ProductReview,
  ProductSortOption,
} from '@/types/product'
import type { Address, UserProfile } from '@/types/user'

const API_BASE_URL = (process.env.NEXT_PUBLIC_API_BASE_URL ?? '').replace(
  /\/+$/,
  '',
)

export class ApiError extends Error {
  status: number
  code?: string

  constructor(message: string, status: number, code?: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
  }
}

interface ApiRequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown
}

export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  // Static demo: without a real API address, requests are answered in the browser.
  if (!API_BASE_URL) {
    try {
      return (await handleDemoRequest(path, options)) as T
    } catch (error) {
      if (error instanceof DemoApiError) {
        throw new ApiError(error.message, error.status, error.code)
      }
      throw error
    }
  }

  const { body, headers, credentials = 'include', ...rest } = options
  const url = `${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`

  const response = await fetch(url, {
    ...rest,
    credentials,
    headers: {
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...headers,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  })

  const payload = (await response.json().catch(() => null)) as
    | { message?: string; code?: string }
    | null

  if (!response.ok) {
    throw new ApiError(
      payload?.message ?? 'خطا در ارتباط با سرور. لطفاً دوباره تلاش کنید.',
      response.status,
      payload?.code,
    )
  }

  return payload as T
}

export interface ProductsQueryParams {
  category?: string
  brand?: string
  sort?: ProductSortOption
  q?: string
  minPrice?: number
  maxPrice?: number
  inStock?: boolean
  discount?: boolean
  limit?: number
}

export interface ProductsResponse {
  items: Product[]
  total: number
  categories: Category[]
  brands: BrandRef[]
}

export interface ProductDetailResponse {
  product: Product
  reviews: ProductReview[]
  relatedProducts: Product[]
}

export interface AddressesResponse {
  addresses: Address[]
  selectedAddressId: string
}

export interface PlaceOrderPayload {
  items?: { productId: string; variantId: string; quantity: number }[]
  shippingMethod: string
  shippingCost: number
  discountAmount: number
  addressSummary: string
  notes?: string
}

export const authApi = {
  me(signal?: AbortSignal) {
    return apiRequest<AuthMeResponse>('/api/auth/me', {
      signal,
      cache: 'no-store',
    })
  },
  verifySession(signal?: AbortSignal) {
    return apiRequest<SessionVerifyResponse>('/api/auth/session', {
      signal,
      cache: 'no-store',
    })
  },
  requestOtp(payload: RequestOtpPayload) {
    return apiRequest<RequestOtpResponse>('/api/auth/request-otp', {
      method: 'POST',
      body: payload,
      cache: 'no-store',
    })
  },
  verifyOtp(payload: VerifyOtpPayload) {
    return apiRequest<AuthSuccessResponse>('/api/auth/verify-otp', {
      method: 'POST',
      body: payload,
      cache: 'no-store',
    })
  },
  loginWithPassword(payload: PasswordLoginPayload) {
    return apiRequest<AuthSuccessResponse>('/api/auth/login-password', {
      method: 'POST',
      body: payload,
      cache: 'no-store',
    })
  },
  verifyResetOtp(payload: VerifyResetOtpPayload) {
    return apiRequest<VerifyResetOtpResponse>(
      '/api/auth/reset-password/verify',
      {
        method: 'POST',
        body: payload,
        cache: 'no-store',
      },
    )
  },
  resetPassword(payload: ResetPasswordPayload) {
    return apiRequest<AuthSuccessResponse>('/api/auth/reset-password', {
      method: 'POST',
      body: payload,
      cache: 'no-store',
    })
  },
  setPassword(payload: SetPasswordPayload) {
    return apiRequest<SetPasswordResponse>('/api/auth/set-password', {
      method: 'POST',
      body: payload,
      cache: 'no-store',
    })
  },
  logout() {
    return apiRequest<LogoutResponse>('/api/auth/logout', {
      method: 'POST',
      cache: 'no-store',
    })
  },
}

export const productsApi = {
  list(params: ProductsQueryParams = {}, signal?: AbortSignal) {
    const search = new URLSearchParams()
    if (params.category && params.category !== 'all') {
      search.set('category', params.category)
    }
    if (params.brand && params.brand !== 'all') {
      search.set('brand', params.brand)
    }
    if (params.sort) search.set('sort', params.sort)
    if (params.q?.trim()) search.set('q', params.q.trim())
    if (typeof params.minPrice === 'number') {
      search.set('minPrice', String(params.minPrice))
    }
    if (typeof params.maxPrice === 'number') {
      search.set('maxPrice', String(params.maxPrice))
    }
    if (params.inStock) search.set('inStock', 'true')
    if (params.discount) search.set('discount', 'true')
    if (typeof params.limit === 'number') {
      search.set('limit', String(params.limit))
    }

    const qs = search.toString()
    return apiRequest<ProductsResponse>(`/api/products${qs ? `?${qs}` : ''}`, {
      signal,
    })
  },
  bySlug(slug: string, signal?: AbortSignal) {
    return apiRequest<ProductDetailResponse>(
      `/api/products/${encodeURIComponent(slug)}`,
      { signal },
    )
  },
}

export const cartApi = {
  get(signal?: AbortSignal) {
    return apiRequest<{ items: CartItem[] }>('/api/cart', {
      signal,
      cache: 'no-store',
    })
  },
  add(payload: { productId: string; variantId?: string; quantity?: number }) {
    return apiRequest<{ items: CartItem[] }>('/api/cart', {
      method: 'POST',
      body: payload,
    })
  },
  update(payload: {
    productId: string
    variantId?: string
    quantity?: number
    delta?: number
  }) {
    return apiRequest<{ items: CartItem[] }>('/api/cart', {
      method: 'PATCH',
      body: payload,
    })
  },
  remove(productId?: string, variantId?: string) {
    const search = new URLSearchParams()
    if (productId) search.set('productId', productId)
    if (variantId) search.set('variantId', variantId)
    const qs = search.toString()
    return apiRequest<{ items: CartItem[] }>(`/api/cart${qs ? `?${qs}` : ''}`, {
      method: 'DELETE',
    })
  },
  merge(items: LocalCartEntry[]) {
    return apiRequest<{ items: CartItem[] }>('/api/cart/merge', {
      method: 'POST',
      body: { items },
      cache: 'no-store',
    })
  },
}

export const addressesApi = {
  list(signal?: AbortSignal) {
    return apiRequest<AddressesResponse>('/api/addresses', {
      signal,
      cache: 'no-store',
    })
  },
  create(address: Omit<Address, 'id'>) {
    return apiRequest<AddressesResponse & { address: Address }>(
      '/api/addresses',
      {
        method: 'POST',
        body: address,
      },
    )
  },
  update(payload: { address?: Address; selectedAddressId?: string }) {
    return apiRequest<AddressesResponse>('/api/addresses', {
      method: 'PATCH',
      body: payload,
    })
  },
  remove(id: string) {
    return apiRequest<AddressesResponse>(
      `/api/addresses?id=${encodeURIComponent(id)}`,
      { method: 'DELETE' },
    )
  },
}

export const ordersApi = {
  list(signal?: AbortSignal) {
    return apiRequest<{ orders: Order[] }>('/api/orders', {
      signal,
      cache: 'no-store',
    })
  },
  place(payload: PlaceOrderPayload) {
    return apiRequest<{ order: Order; orders: Order[] }>('/api/orders', {
      method: 'POST',
      body: payload,
    })
  },
  addReview(payload: { orderId: string; rating: number; comment: string }) {
    return apiRequest<{ review: OrderReview; orders: Order[] }>(
      '/api/orders/reviews',
      {
        method: 'POST',
        body: payload,
      },
    )
  },
}

export const profileApi = {
  get(signal?: AbortSignal) {
    return apiRequest<{ profile: UserProfile }>('/api/profile', {
      signal,
      cache: 'no-store',
    })
  },
  update(profile: Partial<UserProfile>) {
    return apiRequest<{ profile: UserProfile; user?: AuthUser }>('/api/profile', {
      method: 'PATCH',
      body: profile,
    })
  },
}

export const wishlistApi = {
  get(signal?: AbortSignal) {
    return apiRequest<{ wishlistIds: string[] }>('/api/wishlist', {
      signal,
      cache: 'no-store',
    })
  },
  toggle(productId: string) {
    return apiRequest<{ wishlistIds: string[]; added: boolean }>(
      '/api/wishlist',
      {
        method: 'POST',
        body: { productId },
      },
    )
  },
}

export const stockAlertsApi = {
  get(signal?: AbortSignal) {
    return apiRequest<{ stockAlertIds: string[] }>('/api/stock-alerts', {
      signal,
      cache: 'no-store',
    })
  },
  toggle(productId: string) {
    return apiRequest<{ stockAlertIds: string[]; active: boolean }>(
      '/api/stock-alerts',
      {
        method: 'POST',
        body: { productId },
      },
    )
  },
}

export const reviewsApi = {
  list(signal?: AbortSignal) {
    return apiRequest<{ reviews: CustomerReview[] }>('/api/reviews', { signal })
  },
  create(payload: {
    author: string
    city?: string
    rating: number
    comment: string
  }) {
    return apiRequest<{ review: CustomerReview; reviews: CustomerReview[] }>(
      '/api/reviews',
      {
        method: 'POST',
        body: payload,
      },
    )
  },
}

export const contactApi = {
  send(payload: { name: string; phone: string; message: string }) {
    return apiRequest<{
      message: {
        id: string
        name: string
        phone: string
        message: string
        createdAt: string
      }
    }>('/api/contact', {
      method: 'POST',
      body: payload,
    })
  },
}

export const discountApi = {
  validate(payload: { code: string; subtotal: number }) {
    return apiRequest<{
      valid: boolean
      code: string
      percent: number
      discountAmount: number
      description: string
    }>('/api/discount/validate', {
      method: 'POST',
      body: payload,
    })
  },
}
