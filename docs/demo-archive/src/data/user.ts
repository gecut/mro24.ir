import { getDefaultVariant } from '@/lib/product'
import type { CartItem, ShippingMethod } from '@/types/cart'
import type { Order } from '@/types/order'
import type { Address, UserProfile } from '@/types/user'
import { PRODUCTS } from './products'

export const MOCK_USER: UserProfile = {
  id: 'user-1',
  fullName: 'سارا محمدی',
  phone: '۰۹۱۲۳۴۵۶۷۸۹',
  email: 'sara@example.com',
}

export const MOCK_ADDRESSES: Address[] = [
  {
    id: 'addr-1',
    title: 'منزل',
    recipientName: 'سارا محمدی',
    phone: '۰۹۱۲۳۴۵۶۷۸۹',
    city: 'تهران، سعادت‌آباد',
    postalCode: '1987654321',
    fullAddress: 'تهران، سعادت‌آباد، بلوار دریا، کوچه بهار، پلاک ۱۲، واحد ۴',
    isDefault: true,
  },
  {
    id: 'addr-2',
    title: 'محل کار',
    recipientName: 'سارا محمدی',
    phone: '۰۹۱۲۳۴۵۶۷۸۹',
    city: 'تهران، ونک',
    postalCode: '1456789012',
    fullAddress: 'تهران، میدان ونک، خیابان ملاصدرا، ساختمان پارس، طبقه ۳',
    isDefault: false,
  },
]

export const SHIPPING_METHODS: ShippingMethod[] = [
  {
    id: 'ship-express',
    title: 'ارسال فوری هایپرمارکتی (۱ تا ۲ ساعت)',
    subtitle: 'تحویل سریع در زنجیره سرد',
    cost: 65_000,
  },
  {
    id: 'ship-standard',
    title: 'ارسال عادی (بازه زمانی امروز)',
    subtitle: 'ارسال استاندارد در شهر تهران و کرج',
    cost: 35_000,
  },
  {
    id: 'ship-pickup',
    title: 'تحویل حضوری از شعبه مرکزی',
    subtitle: 'آماده‌سازی ظرف ۴۵ دقیقه',
    cost: 0,
  },
]

export const MOCK_CART_ITEMS: CartItem[] = [
  { product: PRODUCTS[0], variantId: getDefaultVariant(PRODUCTS[0]).id, quantity: 2 },
  { product: PRODUCTS[1], variantId: getDefaultVariant(PRODUCTS[1]).id, quantity: 1 },
  { product: PRODUCTS[2], variantId: getDefaultVariant(PRODUCTS[2]).id, quantity: 2 },
  { product: PRODUCTS[3], variantId: getDefaultVariant(PRODUCTS[3]).id, quantity: 1 },
  { product: PRODUCTS[5], variantId: getDefaultVariant(PRODUCTS[5]).id, quantity: 2 },
]

export const MOCK_WISHLIST_IDS: string[] = ['prod-1', 'prod-5', 'prod-8']

export const MOCK_ORDERS: Order[] = [
  {
    id: 'ord-105',
    orderNumber: 'MRO-1405-1088',
    createdAt: '۱۴۰۵/۰۹/۱۲',
    status: 'preparing',
    isConfirmed: true,
    shippingMethod: 'ارسال فوری هایپرمارکتی',
    totalAmount: 387_000,
    shippingCost: 65_000,
    discountAmount: 0,
    addressSummary: 'تهران، سعادت‌آباد، بلوار دریا، پلاک ۱۲',
    items: [
      {
        productId: 'prod-1',
        variantId: 'var-1-170g',
        sku: 'MRO-TUNA-170',
        title: 'کنسرو تن ماهی در روغن ۱۷۰ گرمی',
        variantLabel: '۱۷۰ گرم',
        unitPrice: 118_000,
        quantity: 2,
        discountAmount: 40_000,
      },
      {
        productId: 'prod-4',
        variantId: 'var-4-900g',
        sku: 'PKD-YOG-900',
        title: 'ماست چکیده سنتی پاک‌دیس',
        variantLabel: '۹۰۰ گرم',
        unitPrice: 86_000,
        quantity: 1,
        discountAmount: 12_000,
      },
    ],
  },
  {
    id: 'ord-104',
    orderNumber: 'MRO-1405-1071',
    createdAt: '۱۴۰۵/۰۹/۱۰',
    status: 'delivered',
    isConfirmed: true,
    shippingMethod: 'ارسال عادی',
    totalAmount: 220_000,
    shippingCost: 35_000,
    discountAmount: 0,
    addressSummary: 'تهران، سعادت‌آباد، بلوار دریا، پلاک ۱۲',
    items: [
      {
        productId: 'prod-8',
        variantId: 'var-8-1kg',
        sku: 'BGC-FRT-1KG',
        title: 'میوه‌های تازه دست‌چین مزرعه',
        variantLabel: '۱ کیلوگرم',
        unitPrice: 185_000,
        quantity: 1,
        discountAmount: 30_000,
      },
    ],
  },
  {
    id: 'ord-103',
    orderNumber: 'MRO-1405-1062',
    createdAt: '۱۴۰۵/۰۹/۱۱',
    status: 'pending_payment',
    isConfirmed: false,
    shippingMethod: 'ارسال فوری هایپرمارکتی',
    totalAmount: 243_000,
    shippingCost: 65_000,
    discountAmount: 0,
    addressSummary: 'تهران، میدان ونک، خیابان ملاصدرا، ساختمان پارس',
    items: [
      {
        productId: 'prod-2',
        variantId: 'var-2-450g',
        sku: 'BGC-PASTE-450',
        title: 'رب گوجه‌فرنگی اعلا شیشه‌ای ۴۵۰ گرمی',
        variantLabel: '۴۵۰ گرم',
        unitPrice: 74_000,
        quantity: 1,
        discountAmount: 15_000,
      },
      {
        productId: 'prod-3',
        variantId: 'var-3-700g',
        sku: 'ZRK-SPAG-700',
        title: 'ماکارونی رشته‌ای زرین‌کام ۷۰۰ گرمی',
        variantLabel: '۷۰۰ گرم',
        unitPrice: 52_000,
        quantity: 2,
        discountAmount: 0,
      },
    ],
  },
]
