import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { normalizeIranPhone } from '@/lib/phone'
import { hashPassword } from '@/lib/server/password'
import type { Order } from '@/types/order'
import type { Address, UserProfile } from '@/types/user'
import {
  buildSeedDatabase,
  DEMO_USER_PASSWORD,
  type StoreDatabase,
  type StoredCartItem,
  type StoredUserRecord,
} from './seed-data'

export const DATA_FILE_PATH = path.join(process.cwd(), 'data', 'data.json')

let writeQueue: Promise<void> = Promise.resolve()

interface LegacyStoreDatabase extends Partial<StoreDatabase> {
  profile?: UserProfile
  addresses?: Address[]
  selectedAddressId?: string
  cart?: StoredCartItem[]
  wishlistIds?: string[]
  stockAlertIds?: string[]
  orders?: Order[]
}

/**
 * Seamlessly upgrades legacy v1 single-user data.json snapshots into multi-user v2 format.
 */
function normalizeDatabaseShape(raw: LegacyStoreDatabase): {
  db: StoreDatabase
  migrated: boolean
} {
  if (
    Array.isArray(raw.users) &&
    Array.isArray(raw.sessions) &&
    Array.isArray(raw.otpChallenges)
  ) {
    return { db: raw as StoreDatabase, migrated: false }
  }

  const fallback = buildSeedDatabase()
  const now = new Date().toISOString()

  const migratedUsers: StoredUserRecord[] = Array.isArray(raw.users)
    ? raw.users
    : raw.profile
      ? [
          {
            id: raw.profile.id || 'user-1',
            phone: normalizeIranPhone(raw.profile.phone) || '09123456789',
            fullName: raw.profile.fullName ?? '',
            email: raw.profile.email ?? '',
            passwordHash: hashPassword(DEMO_USER_PASSWORD),
            createdAt: now,
            addresses: Array.isArray(raw.addresses) ? raw.addresses : [],
            selectedAddressId:
              raw.selectedAddressId ?? raw.addresses?.[0]?.id ?? '',
            cart: Array.isArray(raw.cart) ? raw.cart : [],
            wishlistIds: Array.isArray(raw.wishlistIds) ? raw.wishlistIds : [],
            stockAlertIds: Array.isArray(raw.stockAlertIds)
              ? raw.stockAlertIds
              : [],
            orders: Array.isArray(raw.orders) ? raw.orders : [],
          },
        ]
      : fallback.users

  const db: StoreDatabase = {
    meta: {
      seededAt: raw.meta?.seededAt ?? fallback.meta.seededAt,
      version: 2,
    },
    categories: raw.categories ?? fallback.categories,
    brands: raw.brands ?? fallback.brands,
    products: raw.products ?? fallback.products,
    productReviews: raw.productReviews ?? fallback.productReviews,
    testimonials: raw.testimonials ?? fallback.testimonials,
    articles: raw.articles ?? fallback.articles,
    shippingMethods: raw.shippingMethods ?? fallback.shippingMethods,
    users: migratedUsers,
    sessions: Array.isArray(raw.sessions) ? raw.sessions : [],
    otpChallenges: Array.isArray(raw.otpChallenges) ? raw.otpChallenges : [],
    contactMessages: raw.contactMessages ?? [],
  }

  return { db, migrated: true }
}

async function ensureDbFile(): Promise<StoreDatabase> {
  try {
    const raw = await readFile(DATA_FILE_PATH, 'utf-8')
    const parsed = JSON.parse(raw) as LegacyStoreDatabase
    const { db, migrated } = normalizeDatabaseShape(parsed)
    if (migrated) {
      await persistDb(db)
    }
    return db
  } catch {
    const seeded = buildSeedDatabase()
    await persistDb(seeded)
    return seeded
  }
}

async function persistDb(db: StoreDatabase): Promise<void> {
  await mkdir(path.dirname(DATA_FILE_PATH), { recursive: true })
  await writeFile(DATA_FILE_PATH, `${JSON.stringify(db, null, 2)}\n`, 'utf-8')
}

export async function readDb(): Promise<StoreDatabase> {
  await writeQueue
  return ensureDbFile()
}

/**
 * Serializes mutations against data/data.json so concurrent API requests never clobber writes.
 */
export async function updateDb<T>(
  mutator: (db: StoreDatabase) => T | Promise<T>,
): Promise<T> {
  let result!: T
  const nextOperation = writeQueue.then(async () => {
    const db = await ensureDbFile()
    result = await mutator(db)
    await persistDb(db)
  })
  writeQueue = nextOperation.catch(() => {})
  await nextOperation
  return result
}

export function findUserById(
  db: StoreDatabase,
  userId: string,
): StoredUserRecord | undefined {
  return db.users.find((user) => user.id === userId)
}

export { hydrateCartItems, mergeStoredCartItems } from '@/lib/cart-records'
