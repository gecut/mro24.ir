import { NextResponse } from 'next/server'
import { getDefaultVariant, isVariantAvailable } from '@/lib/product'
import { readDb } from '@/lib/server/db'

interface ProductRouteContext {
  params: Promise<{ slug: string }>
}

export async function GET(_request: Request, context: ProductRouteContext) {
  const { slug } = await context.params
  const db = await readDb()

  const activeProducts = db.products.filter((product) => product.isActive)
  const product = activeProducts.find((item) => item.slug === slug)

  if (!product) {
    return NextResponse.json(
      { message: 'محصول مورد نظر یافت نشد.' },
      { status: 404 },
    )
  }

  const reviews = db.productReviews.filter(
    (review) => review.productId === product.id,
  )

  const currentCatIds = new Set(product.categories.map((cat) => cat.id))
  const candidates = activeProducts.filter(
    (item) =>
      item.id !== product.id && isVariantAvailable(getDefaultVariant(item)),
  )
  const sameCategory = candidates.filter((item) =>
    item.categories.some((cat) => currentCatIds.has(cat.id)),
  )
  const others = candidates.filter(
    (item) => !item.categories.some((cat) => currentCatIds.has(cat.id)),
  )
  const relatedProducts = [...sameCategory, ...others].slice(0, 4)

  return NextResponse.json({
    product,
    reviews,
    relatedProducts,
  })
}
