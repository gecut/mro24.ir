import { NextRequest, NextResponse } from 'next/server'
import {
  getDefaultVariant,
  hasProductCategory,
  hasVariantDiscount,
  isVariantAvailable,
  searchProducts,
} from '@/lib/product'
import { readDb } from '@/lib/server/db'
import type { ProductSortOption } from '@/types/product'

export async function GET(request: NextRequest) {
  const db = await readDb()
  const { searchParams } = request.nextUrl

  const category = searchParams.get('category') ?? 'all'
  const brand = searchParams.get('brand') ?? 'all'
  const q = searchParams.get('q') ?? ''
  const sort = (searchParams.get('sort') as ProductSortOption | null) ?? 'newest'
  const minPriceParam = searchParams.get('minPrice')
  const maxPriceParam = searchParams.get('maxPrice')
  const inStockOnly = searchParams.get('inStock') === 'true'
  const discountOnly = searchParams.get('discount') === 'true'
  const limitParam = searchParams.get('limit')

  let list = db.products.filter((product) => product.isActive)

  if (category !== 'all') {
    const matchedCat = db.categories.find(
      (c) => c.slug === category || c.id === category,
    )
    if (matchedCat) {
      list = list.filter((p) => hasProductCategory(p, matchedCat.id))
    }
  }

  if (brand !== 'all') {
    list = list.filter(
      (p) =>
        p.brand.slug === brand ||
        p.brand.id === brand ||
        p.brand.name === brand,
    )
  }

  const minPrice = minPriceParam ? Number(minPriceParam) : null
  const maxPrice = maxPriceParam ? Number(maxPriceParam) : null

  if (minPrice !== null && Number.isFinite(minPrice)) {
    list = list.filter((p) => getDefaultVariant(p).pricing.salePrice >= minPrice)
  }
  if (maxPrice !== null && Number.isFinite(maxPrice)) {
    list = list.filter((p) => getDefaultVariant(p).pricing.salePrice <= maxPrice)
  }

  if (inStockOnly) {
    list = list.filter((p) => isVariantAvailable(getDefaultVariant(p)))
  }

  if (discountOnly) {
    list = list.filter((p) => hasVariantDiscount(getDefaultVariant(p)))
  }

  if (q.trim().length > 0) {
    list = searchProducts(list, q)
  }

  if (sort === 'price-asc') {
    list.sort(
      (a, b) =>
        getDefaultVariant(a).pricing.salePrice -
        getDefaultVariant(b).pricing.salePrice,
    )
  } else if (sort === 'price-desc') {
    list.sort(
      (a, b) =>
        getDefaultVariant(b).pricing.salePrice -
        getDefaultVariant(a).pricing.salePrice,
    )
  } else if (sort === 'popular') {
    list.sort(
      (a, b) =>
        b.stats.ratingAverage * b.stats.ratingCount -
        a.stats.ratingAverage * a.stats.ratingCount,
    )
  } else if (sort === 'bestseller') {
    list.sort((a, b) => b.stats.soldCountRecent - a.stats.soldCountRecent)
  }

  const total = list.length
  const limit = limitParam ? Number(limitParam) : null
  const items =
    limit !== null && Number.isFinite(limit) && limit > 0
      ? list.slice(0, limit)
      : list

  return NextResponse.json({
    items,
    total,
    categories: db.categories,
    brands: db.brands,
  })
}
