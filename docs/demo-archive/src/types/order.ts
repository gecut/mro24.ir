export type OrderStatus =
  | 'pending_payment'
  | 'registered'
  | 'preparing'
  | 'shipped'
  | 'delivered'
  | 'cancelled'

export interface OrderItemSnapshot {
  productId: string
  variantId: string
  sku: string
  title: string
  variantLabel: string
  unitPrice: number
  quantity: number
  discountAmount: number
}

export interface OrderReview {
  id: string
  orderId: string
  author: string
  rating: number
  comment: string
  createdAt: string
}

export interface Order {
  id: string
  orderNumber: string
  createdAt: string
  status: OrderStatus
  isConfirmed: boolean
  shippingMethod: string
  totalAmount: number
  shippingCost: number
  discountAmount: number
  addressSummary: string
  notes?: string
  items: OrderItemSnapshot[]
  reviews?: OrderReview[]
}
