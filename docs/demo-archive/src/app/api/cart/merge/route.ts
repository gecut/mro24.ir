import type { NextRequest } from 'next/server'
import {
  findUserById,
  hydrateCartItems,
  mergeStoredCartItems,
  updateDb,
} from '@/lib/server/db'
import type { StoredCartItem } from '@/lib/server/seed-data'
import { noStoreJson, requireApiSession } from '@/lib/server/session'

export async function POST(request: NextRequest) {
  const auth = await requireApiSession()
  if (!auth.ok) return auth.response

  let body: { items?: StoredCartItem[] }
  try {
    body = (await request.json()) as { items?: StoredCartItem[] }
  } catch {
    return noStoreJson({ message: 'بدنه درخواست نامعتبر است.' }, { status: 400 })
  }

  const incomingItems = Array.isArray(body.items) ? body.items : []

  const items = await updateDb((db) => {
    const user = findUserById(db, auth.user.id)
    if (!user) return []

    user.cart = mergeStoredCartItems(user.cart, incomingItems, db)
    return hydrateCartItems(user.cart, db)
  })

  return noStoreJson({ items })
}
