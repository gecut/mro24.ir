import type { NextRequest } from 'next/server'
import {
  getVariantById,
  isVariantAvailable,
  normalizeVariantQuantity,
} from '@/lib/product'
import { findUserById, hydrateCartItems, readDb, updateDb } from '@/lib/server/db'
import { noStoreJson, requireApiSession } from '@/lib/server/session'

export async function GET() {
  const auth = await requireApiSession()
  if (!auth.ok) return auth.response

  const db = await readDb()
  const user = findUserById(db, auth.user.id)
  return noStoreJson({ items: user ? hydrateCartItems(user.cart, db) : [] })
}

export async function POST(request: NextRequest) {
  const auth = await requireApiSession()
  if (!auth.ok) return auth.response

  let body: { productId?: string; variantId?: string; quantity?: number }
  try {
    body = (await request.json()) as {
      productId?: string
      variantId?: string
      quantity?: number
    }
  } catch {
    return noStoreJson({ message: 'بدنه درخواست نامعتبر است.' }, { status: 400 })
  }

  if (!body.productId) {
    return noStoreJson({ message: 'شناسه محصول الزامی است.' }, { status: 400 })
  }

  const items = await updateDb((db) => {
    const user = findUserById(db, auth.user.id)
    if (!user) return []

    const product = db.products.find((p) => p.id === body.productId)
    if (!product) return hydrateCartItems(user.cart, db)

    const variant = getVariantById(product, body.variantId)
    const requestedQty = body.quantity ?? variant.sellingUnit.minQty
    if (!isVariantAvailable(variant) || requestedQty <= 0) {
      return hydrateCartItems(user.cart, db)
    }

    const existing = user.cart.find(
      (entry) =>
        entry.productId === product.id && entry.variantId === variant.id,
    )
    const nextQty = normalizeVariantQuantity(
      existing ? existing.quantity + requestedQty : requestedQty,
      variant,
    )

    if (nextQty > 0) {
      if (existing) {
        existing.quantity = nextQty
      } else {
        user.cart.push({
          productId: product.id,
          variantId: variant.id,
          quantity: nextQty,
        })
      }
    }

    return hydrateCartItems(user.cart, db)
  })

  return noStoreJson({ items })
}

export async function PATCH(request: NextRequest) {
  const auth = await requireApiSession()
  if (!auth.ok) return auth.response

  let body: {
    productId?: string
    variantId?: string
    quantity?: number
    delta?: number
  }
  try {
    body = (await request.json()) as {
      productId?: string
      variantId?: string
      quantity?: number
      delta?: number
    }
  } catch {
    return noStoreJson({ message: 'بدنه درخواست نامعتبر است.' }, { status: 400 })
  }

  if (!body.productId) {
    return noStoreJson({ message: 'شناسه محصول الزامی است.' }, { status: 400 })
  }

  const items = await updateDb((db) => {
    const user = findUserById(db, auth.user.id)
    if (!user) return []

    const product = db.products.find((p) => p.id === body.productId)
    if (!product) return hydrateCartItems(user.cart, db)

    user.cart = user.cart
      .map((entry) => {
        const matches =
          entry.productId === body.productId &&
          (!body.variantId || entry.variantId === body.variantId)
        if (!matches) return entry

        const variant = getVariantById(product, entry.variantId)
        const rawNext =
          typeof body.delta === 'number'
            ? entry.quantity + body.delta
            : typeof body.quantity === 'number'
              ? body.quantity
              : entry.quantity

        if (!Number.isFinite(rawNext) || rawNext <= 0) {
          return { ...entry, quantity: 0 }
        }

        return {
          ...entry,
          quantity: normalizeVariantQuantity(rawNext, variant),
        }
      })
      .filter((entry) => entry.quantity > 0)

    return hydrateCartItems(user.cart, db)
  })

  return noStoreJson({ items })
}

export async function DELETE(request: NextRequest) {
  const auth = await requireApiSession()
  if (!auth.ok) return auth.response

  const { searchParams } = request.nextUrl
  const productId = searchParams.get('productId')
  const variantId = searchParams.get('variantId')

  const items = await updateDb((db) => {
    const user = findUserById(db, auth.user.id)
    if (!user) return []

    if (!productId) {
      user.cart = []
    } else {
      user.cart = user.cart.filter((entry) =>
        variantId
          ? !(entry.productId === productId && entry.variantId === variantId)
          : entry.productId !== productId,
      )
    }
    return hydrateCartItems(user.cart, db)
  })

  return noStoreJson({ items })
}
