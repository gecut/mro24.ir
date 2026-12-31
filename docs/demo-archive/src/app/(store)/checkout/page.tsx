import { Suspense } from 'react'
import { RequireAuth } from '@/components/features/auth/RequireAuth'
import { Breadcrumb } from '@/components/ui/Breadcrumb'
import { SectionHeading } from '@/components/ui/SectionHeading'
import { CheckoutView } from '@/components/features/checkout/CheckoutView'
import { CheckoutSkeleton } from '@/components/ui/skeletons/CheckoutSkeleton'
import { SkeletonDelay } from '@/components/ui/SkeletonDelay'

export default function CheckoutPage() {
  return (
    <RequireAuth redirectTo="/checkout" fallback={<CheckoutSkeleton />}>
      <SkeletonDelay skeleton={<CheckoutSkeleton />}>
        <Suspense fallback={<CheckoutSkeleton />}>
          <div className="mx-auto max-w-7xl space-y-6 px-4 pb-28 sm:px-6 md:pb-10">
            <Breadcrumb
              items={[
                { label: 'خانه', href: '/' },
                { label: 'سبد خرید', href: '/cart' },
                { label: 'تسویه‌حساب' },
              ]}
            />

            <SectionHeading
              title="تسویه‌حساب و ثبت نهایی سفارش"
              subtitle="انتخاب آدرس ارسال، روش تحویل و پرداخت"
            />

            <CheckoutView />
          </div>
        </Suspense>
      </SkeletonDelay>
    </RequireAuth>
  )
}
