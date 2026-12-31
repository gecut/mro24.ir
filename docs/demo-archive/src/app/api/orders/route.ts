import type { NextRequest } from 'next/server'
import { getVariantById } from '@/lib/product'
import { findUserById, hydrateCartItems, readDb, updateDb } from '@/lib/server/db'
import { noStoreJson, requireApiSession } from '@/lib/server/session'
import type { Order } from '@/types/order'

export async function GET() {
  const auth = await requireApiSession()
  if (!auth.ok) return auth.response

  const db = await readDb()
  const user = findUserById(db, auth.user.id)
  return noStoreJson({ orders: user?.orders ?? [] })
}

export async function POST(request: NextRequest) {
  const auth = await requireApiSession()
  if (!auth.ok) return auth.response

  let body: {
    items?: { productId: string; variantId: string; quantity: number }[]
    shippingMethod?: string
    shippingCost?: number
    discountAmount?: number
    addressSummary?: string
    notes?: string
  }
  try {
    body = (await request.json()) as {
      items?: { productId: string; variantId: string; quantity: number }[]
      shippingMethod?: string
      shippingCost?: number
      discountAmount?: number
      addressSummary?: string
      notes?: string
    }
  } catch {
    return noStoreJson({ message: 'بدنه درخواست نامعتبر است.' }, { status: 400 })
  }

  const result = await updateDb((db) => {
    const user = findUserById(db, auth.user.id)
    if (!user) return null

    const sourceItems =
      Array.isArray(body.items) && body.items.length > 0
        ? body.items
        : user.cart
    const cartItems = hydrateCartItems(sourceItems, db)
    if (cartItems.length === 0) {
      return null
    }

    const subtotal = cartItems.reduce((sum, item) => {
      const variant = getVariantById(item.product, item.variantId)
      return sum + Math.round(variant.pricing.salePrice * item.quantity)
    }, 0)

    const shippingCost = Number(body.shippingCost ?? 0)
    const discountAmount = Number(body.discountAmount ?? 0)

    const created: Order = {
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
      notes: body.notes?.trim() ? body.notes.trim() : undefined,
      items: cartItems.map((item) => {
        const variant = getVariantById(item.product, item.variantId)
        const unitDiscount = Math.max(
          0,
          variant.pricing.basePrice - variant.pricing.salePrice,
        )
        return {
          productId: item.product.id,
          variantId: variant.id,
          sku: variant.sku,
          title: item.product.title,
          variantLabel: variant.label,
          unitPrice: variant.pricing.salePrice,
          quantity: item.quantity,
          discountAmount: Math.round(unitDiscount * item.quantity),
        }
      }),
    }

    user.orders.unshift(created)
    user.cart = []

    return {
      order: created,
      orders: user.orders,
    }
  })

  if (!result) {
    return noStoreJson({ message: 'سبد خرید خالی است.' }, { status: 400 })
  }

  return noStoreJson(result, { status: 201 })
}
