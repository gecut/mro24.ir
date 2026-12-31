import type { Product } from './product'

export interface CartItem {
  product: Product
  variantId: string
  quantity: number
}

export interface ShippingMethod {
  id: string
  title: string
  subtitle: string
  cost: number
}
