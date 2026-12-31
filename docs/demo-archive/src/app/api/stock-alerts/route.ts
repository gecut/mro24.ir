import type { NextRequest } from 'next/server'
import { findUserById, readDb, updateDb } from '@/lib/server/db'
import { noStoreJson, requireApiSession } from '@/lib/server/session'

export async function GET() {
  const auth = await requireApiSession()
  if (!auth.ok) return auth.response

  const db = await readDb()
  const user = findUserById(db, auth.user.id)
  return noStoreJson({ stockAlertIds: user?.stockAlertIds ?? [] })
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
      return { stockAlertIds: [], active: false }
    }

    const exists = user.stockAlertIds.includes(productId)
    user.stockAlertIds = exists
      ? user.stockAlertIds.filter((id) => id !== productId)
      : [...user.stockAlertIds, productId]

    return {
      stockAlertIds: user.stockAlertIds,
      active: !exists,
    }
  })

  return noStoreJson(result)
}
