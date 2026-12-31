import { Breadcrumb } from '@/components/ui/Breadcrumb'
import { SectionHeading } from '@/components/ui/SectionHeading'
import { CartView } from '@/components/features/cart/CartView'
import { getFeaturedProducts } from '@/services/catalog.service'
import { SkeletonDelay } from '@/components/ui/SkeletonDelay'
import { CartSkeleton } from '@/components/ui/skeletons/CartSkeleton'

export default function CartPage() {
  const suggestedProducts = getFeaturedProducts(4)

  return (
    <SkeletonDelay skeleton={<CartSkeleton />}>
      <div className="mx-auto max-w-7xl space-y-6 px-4 pb-28 sm:px-6 md:pb-10">
        <Breadcrumb
          items={[{ label: 'خانه', href: '/' }, { label: 'سبد خرید' }]}
        />

        <SectionHeading
          title="سبد خرید"
          subtitle="بررسی اقلام انتخاب‌شده و ادامه فرایند خرید"
        />

        <CartView suggestedProducts={suggestedProducts} />
      </div>
    </SkeletonDelay>
  )
}
