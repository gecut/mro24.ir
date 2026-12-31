import { HOME_TESTIMONIALS, type CustomerReview } from '@/data/home'
import {
  MOCK_ADDRESSES,
  MOCK_CART_ITEMS,
  MOCK_ORDERS,
  MOCK_USER,
  MOCK_WISHLIST_IDS,
} from '@/data/user'
import { normalizeIranPhone } from '@/lib/phone'
import type { StoredCartItem } from '@/lib/cart-records'
import type { Order } from '@/types/order'
import type { Address } from '@/types/user'

const STORAGE_KEY = 'mro_demo_db_v1'

export interface DemoUser {
  id: string
  phone: string
  fullName: string
  email: string
  /**
   * Passwords are never written to storage, only their origin:
   * `seed` = the published demo password, `custom` = chosen by the visitor.
   */
  password: 'none' | 'seed' | 'custom'
  createdAt: string
  addresses: Address[]
  selectedAddressId: string
  cart: StoredCartItem[]
  wishlistIds: string[]
  stockAlertIds: string[]
  orders: Order[]
}

/** Everything a visitor can change. The catalog always comes from src/data. */
export interface DemoDatabase {
  sessionUserId: string | null
  users: DemoUser[]
  testimonials: CustomerReview[]
}

function createInitialDatabase(): DemoDatabase {
  const phone = normalizeIranPhone(MOCK_USER.phone)
  return {
    sessionUserId: null,
    users: [
      {
        id: MOCK_USER.id,
        phone,
        fullName: MOCK_USER.fullName,
        email: MOCK_USER.email ?? '',
        password: 'seed',
        createdAt: new Date().toISOString(),
        addresses: MOCK_ADDRESSES.map((address) => ({
          ...address,
          phone: normalizeIranPhone(address.phone) || phone,
        })),
        selectedAddressId: MOCK_ADDRESSES[0]?.id ?? '',
        cart: MOCK_CART_ITEMS.slice(0, 1).map((item) => ({
          productId: item.product.id,
          variantId: item.variantId,
          quantity: 1,
        })),
        wishlistIds: [...MOCK_WISHLIST_IDS],
        stockAlertIds: [],
        orders: structuredClone(MOCK_ORDERS),
      },
    ],
    testimonials: structuredClone(HOME_TESTIMONIALS),
  }
}

// Used when the browser blocks localStorage, so the demo still works until reload.
let memoryDatabase: DemoDatabase | null = null

export function readDemoDb(): DemoDatabase {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (raw) return JSON.parse(raw) as DemoDatabase
  } catch {
    // Blocked storage or a corrupt snapshot: continue below.
  }
  return memoryDatabase ?? createInitialDatabase()
}

/** Runs the mutator and saves only when it does not throw. */
export function updateDemoDb<T>(mutator: (db: DemoDatabase) => T): T {
  const db = readDemoDb()
  const result = mutator(db)
  memoryDatabase = db
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(db))
  } catch {
    // Kept in memory only.
  }
  return result
}
