import type { NextRequest } from 'next/server'
import { findUserById, updateDb } from '@/lib/server/db'
import { noStoreJson, requireApiSession } from '@/lib/server/session'
import type { OrderReview } from '@/types/order'

export async function POST(request: NextRequest) {
  const auth = await requireApiSession()
  if (!auth.ok) return auth.response

  let body: { orderId?: string; rating?: number; comment?: string }
  try {
    body = (await request.json()) as {
      orderId?: string
      rating?: number
      comment?: string
    }
  } catch {
    return noStoreJson({ message: 'بدنه درخواست نامعتبر است.' }, { status: 400 })
  }

  const orderId = body.orderId?.trim()
  const comment = body.comment?.trim()
  const rating = Math.min(5, Math.max(1, Math.round(Number(body.rating) || 5)))

  if (!orderId) {
    return noStoreJson({ message: 'شناسه سفارش الزامی است.' }, { status: 400 })
  }

  if (!comment) {
    return noStoreJson(
      { message: 'لطفاً متن نظر خود را وارد کنید.' },
      { status: 400 },
    )
  }

  const result = await updateDb((db) => {
    const user = findUserById(db, auth.user.id)
    if (!user) return null

    const order = user.orders.find((entry) => entry.id === orderId)
    if (!order) return null

    const review: OrderReview = {
      id: `orev-${Date.now()}`,
      orderId: order.id,
      author: user.fullName.trim() || user.phone,
      rating,
      comment,
      createdAt: new Intl.DateTimeFormat('fa-IR').format(new Date()),
    }

    order.reviews = [review, ...(order.reviews ?? [])]

    return {
      review,
      orders: user.orders,
    }
  })

  if (!result) {
    return noStoreJson(
      { message: 'سفارش مورد نظر برای این حساب کاربری یافت نشد.' },
      { status: 404 },
    )
  }

  return noStoreJson(result, { status: 201 })
}
