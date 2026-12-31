import { RequireAuth } from '@/components/features/auth/RequireAuth'
import { Breadcrumb } from '@/components/ui/Breadcrumb'
import { SectionHeading } from '@/components/ui/SectionHeading'
import { DashboardView } from '@/components/features/dashboard/DashboardView'
import { DashboardSkeleton } from '@/components/ui/skeletons/DashboardSkeleton'
import { getProducts } from '@/services/catalog.service'
import { SkeletonDelay } from '@/components/ui/SkeletonDelay'

export default function DashboardPage() {
  const allProducts = getProducts()

  return (
    <RequireAuth redirectTo="/dashboard" fallback={<DashboardSkeleton />}>
      <SkeletonDelay skeleton={<DashboardSkeleton />}>
        <div className="mx-auto max-w-7xl space-y-6 px-4 pb-8 sm:px-6">
          <Breadcrumb
            items={[{ label: 'خانه', href: '/' }, { label: 'داشبورد کاربری' }]}
          />

          <SectionHeading
            title="داشبورد کاربری"
            subtitle="شماتیک کلی، سفارشات انجام شده، علاقه‌مندی‌ها، آدرس‌ها و پروفایل کاربر"
          />

          <DashboardView allProducts={allProducts} />
        </div>
      </SkeletonDelay>
    </RequireAuth>
  )
}
