import {
  getDefaultVariant,
  getVariantById,
  isVariantAvailable,
  normalizeVariantQuantity,
} from '@/lib/product'
import type { CartItem } from '@/types/cart'
import type { Product } from '@/types/product'

export interface StoredCartItem {
  productId: string
  variantId: string
  quantity: number
}

export function hydrateCartItems(
  storedCart: StoredCartItem[],
  { products }: { products: Product[] },
): CartItem[] {
  const productMap = new Map(products.map((product) => [product.id, product]))
  const hydrated: CartItem[] = []

  for (const entry of storedCart) {
    const product = productMap.get(entry.productId)
    if (!product || entry.quantity <= 0) continue
    const variantId = entry.variantId || getDefaultVariant(product).id
    hydrated.push({
      product,
      variantId,
      quantity: entry.quantity,
    })
  }

  return hydrated
}

/**
 * Merges incoming guest localStorage cart entries into an existing account cart,
 * clamping quantities to valid variant steps and stock limits.
 */
export function mergeStoredCartItems(
  existingCart: StoredCartItem[],
  incomingItems: StoredCartItem[],
  { products }: { products: Product[] },
): StoredCartItem[] {
  const productMap = new Map(products.map((product) => [product.id, product]))
  const merged = existingCart.map((entry) => ({ ...entry }))

  for (const incoming of incomingItems) {
    if (!incoming?.productId || !Number.isFinite(incoming.quantity) || incoming.quantity <= 0) {
      continue
    }

    const product = productMap.get(incoming.productId)
    if (!product) continue

    const variant = getVariantById(product, incoming.variantId)
    if (!isVariantAvailable(variant)) continue

    const existing = merged.find(
      (entry) =>
        entry.productId === product.id && entry.variantId === variant.id,
    )

    const combinedRaw = existing
      ? existing.quantity + incoming.quantity
      : incoming.quantity
    const normalizedQty = normalizeVariantQuantity(combinedRaw, variant)

    if (normalizedQty <= 0) continue

    if (existing) {
      existing.quantity = normalizedQty
    } else {
      merged.push({
        productId: product.id,
        variantId: variant.id,
        quantity: normalizedQty,
      })
    }
  }

  return merged
}
