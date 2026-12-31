import type { CustomerReview } from '@/data/home'
import { BRANDS, CATEGORIES, PRODUCTS, PRODUCT_REVIEWS } from '@/data/products'
import {
  hydrateCartItems,
  mergeStoredCartItems,
  type StoredCartItem,
} from '@/lib/cart-records'
import { isValidIranPhone, normalizeIranPhone } from '@/lib/phone'
import {
  getDefaultVariant,
  getVariantById,
  hasProductCategory,
  hasVariantDiscount,
  isVariantAvailable,
  normalizeVariantQuantity,
  searchProducts,
} from '@/lib/product'
import { getRelatedProducts } from '@/services/catalog.service'
import type { Order, OrderReview } from '@/types/order'
import type { Address, UserProfile } from '@/types/user'
import * as auth from './auth'
import { DemoApiError } from './error'
import { simulateNetwork } from './network'
import { readDemoDb, updateDemoDb, type DemoUser } from './store'

/**
 * In-browser stand-in for src/app/api, used by the static export where no server
 * exists. Paths, payloads and messages mirror the route handlers.
 */

const CATALOG = { products: PRODUCTS }

interface DemoRequest {
  query: URLSearchParams
  // Payloads come from the typed clients in src/lib/api.ts.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  body: any
}

type DemoHandler = (request: DemoRequest) => unknown

const badRequest = (message: string) => new DemoApiError(message, 400)

/** Reads the signed-in user's data; throws 401 for guests. */
function readUser<T>(select: (user: DemoUser) => T): T {
  return select(auth.requireSessionUser(readDemoDb()))
}

/** Mutates the signed-in user's data; throws 401 for guests. */
function updateUser<T>(mutate: (user: DemoUser) => T): T {
  return updateDemoDb((db) => mutate(auth.requireSessionUser(db)))
}

const cartOf = (user: DemoUser) => ({
  items: hydrateCartItems(user.cart, CATALOG),
})

const addressesOf = (user: DemoUser) => ({
  addresses: user.addresses,
  selectedAddressId: user.selectedAddressId || user.addresses[0]?.id || '',
})

const profileOf = (user: DemoUser): UserProfile => ({
  id: user.id,
  fullName: user.fullName,
  phone: user.phone,
  email: user.email,
})

function toggleId(ids: string[], id: string): string[] {
  return ids.includes(id) ? ids.filter((item) => item !== id) : [...ids, id]
}

function listProducts({ query }: DemoRequest) {
  const category = query.get('category') ?? 'all'
  const brand = query.get('brand') ?? 'all'
  const text = query.get('q') ?? ''
  const minPrice = Number(query.get('minPrice') ?? 0)
  const maxPrice = Number(query.get('maxPrice') ?? Infinity)
  const limit = Number(query.get('limit') ?? 0)
  const priceOf = (product: (typeof PRODUCTS)[number]) =>
    getDefaultVariant(product).pricing.salePrice

  let list = PRODUCTS.filter((product) => {
    const variant = getDefaultVariant(product)
    const price = variant.pricing.salePrice
    return (
      product.isActive &&
      price >= minPrice &&
      price <= maxPrice &&
      (query.get('inStock') !== 'true' || isVariantAvailable(variant)) &&
      (query.get('discount') !== 'true' || hasVariantDiscount(variant)) &&
      (brand === 'all' ||
        [product.brand.slug, product.brand.id, product.brand.name].includes(brand))
    )
  })

  const matchedCategory = CATEGORIES.find(
    (item) => item.slug === category || item.id === category,
  )
  if (matchedCategory) {
    list = list.filter((product) => hasProductCategory(product, matchedCategory.id))
  }
  if (text.trim()) list = searchProducts(list, text)

  switch (query.get('sort')) {
    case 'price-asc':
      list.sort((a, b) => priceOf(a) - priceOf(b))
      break
    case 'price-desc':
      list.sort((a, b) => priceOf(b) - priceOf(a))
      break
    case 'popular':
      list.sort(
        (a, b) =>
          b.stats.ratingAverage * b.stats.ratingCount -
          a.stats.ratingAverage * a.stats.ratingCount,
      )
      break
    case 'bestseller':
      list.sort((a, b) => b.stats.soldCountRecent - a.stats.soldCountRecent)
      break
  }

  return {
    items: limit > 0 ? list.slice(0, limit) : list,
    total: list.length,
    categories: CATEGORIES,
    brands: BRANDS,
  }
}

function getProduct(slug: string) {
  const product = PRODUCTS.find((item) => item.isActive && item.slug === slug)
  if (!product) throw new DemoApiError('محصول مورد نظر یافت نشد.', 404)
  return {
    product,
    reviews: PRODUCT_REVIEWS.filter((review) => review.productId === product.id),
    relatedProducts: getRelatedProducts(product.id, 4),
  }
}

function addToCart(user: DemoUser, body: Partial<StoredCartItem>) {
  const product = PRODUCTS.find((item) => item.id === body.productId)
  if (!product) return cartOf(user)

  const variant = getVariantById(product, body.variantId)
  user.cart = mergeStoredCartItems(
    user.cart,
    [
      {
        productId: product.id,
        variantId: variant.id,
        quantity: body.quantity ?? variant.sellingUnit.minQty,
      },
    ],
    CATALOG,
  )
  return cartOf(user)
}

function updateCart(
  user: DemoUser,
  body: Partial<StoredCartItem> & { delta?: number },
) {
  const product = PRODUCTS.find((item) => item.id === body.productId)
  if (!product) return cartOf(user)

  user.cart = user.cart
    .map((entry) => {
      if (
        entry.productId !== product.id ||
        (body.variantId && entry.variantId !== body.variantId)
      ) {
        return entry
      }
      const next =
        typeof body.delta === 'number'
          ? entry.quantity + body.delta
          : (body.quantity ?? entry.quantity)
      return {
        ...entry,
        quantity:
          next > 0
            ? normalizeVariantQuantity(
                next,
                getVariantById(product, entry.variantId),
              )
            : 0,
      }
    })
    .filter((entry) => entry.quantity > 0)
  return cartOf(user)
}

function placeOrder(
  user: DemoUser,
  body: {
    items?: StoredCartItem[]
    shippingMethod?: string
    shippingCost?: number
    discountAmount?: number
    addressSummary?: string
    notes?: string
  },
) {
  const cartItems = hydrateCartItems(
    body.items?.length ? body.items : user.cart,
    CATALOG,
  )
  if (cartItems.length === 0) throw badRequest('سبد خرید خالی است.')

  const lines = cartItems.map(({ product, variantId, quantity }) => {
    const variant = getVariantById(product, variantId)
    const { basePrice, salePrice } = variant.pricing
    return {
      productId: product.id,
      variantId: variant.id,
      sku: variant.sku,
      title: product.title,
      variantLabel: variant.label,
      unitPrice: salePrice,
      quantity,
      discountAmount: Math.round(Math.max(0, basePrice - salePrice) * quantity),
    }
  })
  const subtotal = lines.reduce(
    (sum, line) => sum + Math.round(line.unitPrice * line.quantity),
    0,
  )
  const shippingCost = Number(body.shippingCost ?? 0)
  const discountAmount = Number(body.discountAmount ?? 0)

  const order: Order = {
    id: `ord-${Date.now()}`,
    orderNumber: `MRO-1405-${Math.floor(1100 + Math.random() * 800)}`,
    createdAt: new Intl.DateTimeFormat('fa-IR').format(new Date()),
    status: 'registered',
    isConfirmed: true,
    shippingMethod: body.shippingMethod || 'ارسال عادی',
    totalAmount: Math.max(0, subtotal + shippingCost - discountAmount),
    shippingCost,
    discountAmount,
    addressSummary: body.addressSummary || 'تهران، آدرس ثبت‌شده کاربر',
    notes: body.notes?.trim() || undefined,
    items: lines,
  }
  user.orders.unshift(order)
  user.cart = []
  return { order, orders: user.orders }
}

function addOrderReview(
  user: DemoUser,
  body: { orderId?: string; rating?: number; comment?: string },
) {
  const comment = body.comment?.trim()
  if (!comment) throw badRequest('لطفاً متن نظر خود را وارد کنید.')

  const order = user.orders.find((entry) => entry.id === body.orderId)
  if (!order) {
    throw new DemoApiError(
      'سفارش مورد نظر برای این حساب کاربری یافت نشد.',
      404,
    )
  }

  const review: OrderReview = {
    id: `orev-${Date.now()}`,
    orderId: order.id,
    author: user.fullName.trim() || user.phone,
    rating: Math.min(5, Math.max(1, Math.round(Number(body.rating) || 5))),
    comment,
    createdAt: new Intl.DateTimeFormat('fa-IR').format(new Date()),
  }
  order.reviews = [review, ...(order.reviews ?? [])]
  return { review, orders: user.orders }
}

function createAddress(user: DemoUser, body: Omit<Address, 'id'>) {
  if (!body.city?.trim() || !body.fullAddress?.trim()) {
    throw badRequest('شهر و نشانی کامل الزامی است.')
  }
  const address: Address = {
    ...body,
    id: `addr-${Date.now()}`,
    title: body.title?.trim() || 'آدرس جدید',
    recipientName: body.recipientName?.trim() || user.fullName || 'کاربر مستر اُ',
    phone: body.phone?.trim() || user.phone,
    city: body.city.trim(),
    fullAddress: body.fullAddress.trim(),
  }
  user.addresses.push(address)
  user.selectedAddressId = address.id
  return { address, ...addressesOf(user) }
}

function updateProfile({ body }: DemoRequest) {
  return updateDemoDb((db) => {
    const user = auth.requireSessionUser(db)
    if (typeof body.phone === 'string' && body.phone.trim()) {
      const phone = normalizeIranPhone(body.phone)
      if (!isValidIranPhone(phone)) {
        throw badRequest('شماره موبایل باید ۱۱ رقم و با ۰۹ شروع شود.')
      }
      if (db.users.some((other) => other.id !== user.id && other.phone === phone)) {
        throw new DemoApiError(
          'این شماره موبایل قبلاً برای حساب دیگری ثبت شده است.',
          409,
        )
      }
      user.phone = phone
    }
    if (typeof body.fullName === 'string') user.fullName = body.fullName.trim()
    if (typeof body.email === 'string') user.email = body.email.trim()
    return { profile: profileOf(user), user: auth.toAuthUser(user) }
  })
}

function createReview({ body }: DemoRequest) {
  if (!body.author?.trim() || !body.comment?.trim()) {
    throw badRequest('لطفاً نام و متن نظر خود را وارد کنید.')
  }
  const review: CustomerReview = {
    id: `rev-user-${Date.now()}`,
    author: body.author.trim(),
    city: body.city?.trim() || 'مشتری مستر اُ',
    rating: Math.min(5, Math.max(1, Number(body.rating ?? 5))),
    date: 'هم‌اکنون',
    comment: body.comment.trim(),
  }
  return updateDemoDb((db) => {
    db.testimonials.unshift(review)
    return { review, reviews: db.testimonials }
  })
}

function sendContactMessage({ body }: DemoRequest) {
  if (!body.name?.trim() || !body.message?.trim()) {
    throw badRequest('لطفاً نام و متن پیام خود را وارد کنید.')
  }
  // Nothing reads contact messages in the demo, so they are not stored.
  return {
    message: {
      id: `msg-${Date.now()}`,
      name: body.name.trim(),
      phone: body.phone?.trim() ?? '',
      message: body.message.trim(),
      createdAt: new Date().toISOString(),
    },
  }
}

function validateDiscount({ body }: DemoRequest) {
  const code = (body.code ?? '').trim().toUpperCase()
  if (code !== 'MRO10') {
    throw badRequest('لطفاً کد معتبر وارد کنید (مثلاً MRO10).')
  }
  return {
    valid: true,
    code,
    percent: 10,
    discountAmount: Math.round(Math.max(0, Number(body.subtotal ?? 0)) * 0.1),
    description: '۱۰٪ تخفیف روی مبلغ سفارش شما محاسبه گردید.',
  }
}

const HANDLERS: Record<string, DemoHandler> = {
  'GET /api/auth/me': () => {
    const user = auth.getSessionUser()
    return { authenticated: Boolean(user), user: user && auth.toAuthUser(user) }
  },
  'GET /api/auth/session': () => {
    const user = auth.getSessionUser()
    return user
      ? { valid: true, user: auth.toAuthUser(user) }
      : { valid: false, user: null, reason: 'missing' }
  },
  'POST /api/auth/request-otp': ({ body }) => auth.requestOtp(body),
  'POST /api/auth/verify-otp': ({ body }) => auth.verifyOtp(body),
  'POST /api/auth/login-password': ({ body }) => auth.loginWithPassword(body),
  'POST /api/auth/reset-password/verify': ({ body }) => auth.verifyResetOtp(body),
  'POST /api/auth/reset-password': ({ body }) => auth.resetPassword(body),
  'POST /api/auth/set-password': ({ body }) => auth.setPassword(body),
  'POST /api/auth/logout': () => auth.logout(),

  'GET /api/products': listProducts,

  'GET /api/cart': () => readUser(cartOf),
  'POST /api/cart': ({ body }) => updateUser((user) => addToCart(user, body)),
  'PATCH /api/cart': ({ body }) => updateUser((user) => updateCart(user, body)),
  'DELETE /api/cart': ({ query }) =>
    updateUser((user) => {
      const productId = query.get('productId')
      const variantId = query.get('variantId')
      user.cart = productId
        ? user.cart.filter(
            (entry) =>
              entry.productId !== productId ||
              (variantId !== null && entry.variantId !== variantId),
          )
        : []
      return cartOf(user)
    }),
  'POST /api/cart/merge': ({ body }) =>
    updateUser((user) => {
      user.cart = mergeStoredCartItems(user.cart, body.items ?? [], CATALOG)
      return cartOf(user)
    }),

  'GET /api/addresses': () => readUser(addressesOf),
  'POST /api/addresses': ({ body }) =>
    updateUser((user) => createAddress(user, body)),
  'PATCH /api/addresses': ({ body }) =>
    updateUser((user) => {
      user.addresses = user.addresses.map((address) =>
        address.id === body.address?.id ? body.address : address,
      )
      if (user.addresses.some((item) => item.id === body.selectedAddressId)) {
        user.selectedAddressId = body.selectedAddressId
      }
      return addressesOf(user)
    }),
  'DELETE /api/addresses': ({ query }) =>
    updateUser((user) => {
      const id = query.get('id')
      user.addresses = user.addresses.filter((address) => address.id !== id)
      if (user.selectedAddressId === id) user.selectedAddressId = ''
      return addressesOf(user)
    }),

  'GET /api/orders': () => readUser(({ orders }) => ({ orders })),
  'POST /api/orders': ({ body }) => updateUser((user) => placeOrder(user, body)),
  'POST /api/orders/reviews': ({ body }) =>
    updateUser((user) => addOrderReview(user, body)),

  'GET /api/profile': () => readUser((user) => ({ profile: profileOf(user) })),
  'PATCH /api/profile': updateProfile,

  'GET /api/wishlist': () => readUser(({ wishlistIds }) => ({ wishlistIds })),
  'POST /api/wishlist': ({ body }) =>
    updateUser((user) => {
      user.wishlistIds = toggleId(user.wishlistIds, body.productId)
      return {
        wishlistIds: user.wishlistIds,
        added: user.wishlistIds.includes(body.productId),
      }
    }),

  'GET /api/stock-alerts': () =>
    readUser(({ stockAlertIds }) => ({ stockAlertIds })),
  'POST /api/stock-alerts': ({ body }) =>
    updateUser((user) => {
      user.stockAlertIds = toggleId(user.stockAlertIds, body.productId)
      return {
        stockAlertIds: user.stockAlertIds,
        active: user.stockAlertIds.includes(body.productId),
      }
    }),

  'GET /api/reviews': () => ({ reviews: readDemoDb().testimonials }),
  'POST /api/reviews': createReview,
  'POST /api/contact': sendContactMessage,
  'POST /api/discount/validate': validateDiscount,
}

const PRODUCT_DETAIL_PREFIX = '/api/products/'

export async function handleDemoRequest(
  path: string,
  {
    method = 'GET',
    body,
    signal,
  }: { method?: string; body?: unknown; signal?: AbortSignal | null } = {},
): Promise<unknown> {
  const { pathname, searchParams: query } = new URL(path, 'http://demo.local')
  // Reads always succeed: without a session and a filled cart, the failure states
  // of checkout and the dashboard forms could not be reached.
  await simulateNetwork({ signal, canFail: method !== 'GET' })

  const isProductDetail =
    method === 'GET' && pathname.startsWith(PRODUCT_DETAIL_PREFIX)
  const handler: DemoHandler | undefined = isProductDetail
    ? () =>
        getProduct(
          decodeURIComponent(pathname.slice(PRODUCT_DETAIL_PREFIX.length)),
        )
    : HANDLERS[`${method} ${pathname}`]
  if (!handler) throw new DemoApiError('مسیر مورد نظر یافت نشد.', 404)

  // Copied like a network response, so the UI can never mutate the store.
  return structuredClone(handler({ query, body: body ?? {} }))
}
