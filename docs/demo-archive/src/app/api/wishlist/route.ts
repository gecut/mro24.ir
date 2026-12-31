import type { NextRequest } from 'next/server'
import { findUserById, readDb, updateDb } from '@/lib/server/db'
import { noStoreJson, requireApiSession } from '@/lib/server/session'

export async function GET() {
  const auth = await requireApiSession()
  if (!auth.ok) return auth.response

  const db = await readDb()
  const user = findUserById(db, auth.user.id)
  return noStoreJson({ wishlistIds: user?.wishlistIds ?? [] })
}

export async function POST(request: NextRequest) {
  const auth = await requireApiSession()
  if (!auth.ok) return auth.response

  let body: { productId?: string }
  try {
    body = (await request.json()) as { productId?: string }
  } catch {
    return noStoreJson({ message: 'بدنه درخواست نامعتبر است.' }, { status: 400 })
  }

  if (!body.productId) {
    return noStoreJson({ message: 'شناسه محصول الزامی است.' }, { status: 400 })
  }

  const productId = body.productId
  const result = await updateDb((db) => {
    const user = findUserById(db, auth.user.id)
    if (!user) {
      return { wishlistIds: [], added: false }
    }

    const exists = user.wishlistIds.includes(productId)
    user.wishlistIds = exists
      ? user.wishlistIds.filter((id) => id !== productId)
      : [...user.wishlistIds, productId]

    return {
      wishlistIds: user.wishlistIds,
      added: !exists,
    }
  })

  return noStoreJson(result)
}
