import { Breadcrumb } from '@/components/ui/Breadcrumb'
import { SectionHeading } from '@/components/ui/SectionHeading'
import { ProductsCatalogClient } from '@/components/features/products/ProductsCatalogClient'
import {
  getBrands,
  getCategories,
  getProducts,
} from '@/services/catalog.service'
import { SkeletonDelay } from '@/components/ui/SkeletonDelay'
import { ProductsCatalogSkeleton } from '@/components/ui/skeletons/ProductsCatalogSkeleton'

export default function ProductsPage() {
  const categories = getCategories()
  const brands = getBrands()
  const products = getProducts()

  return (
    <SkeletonDelay skeleton={<ProductsCatalogSkeleton />}>
      <div className="mx-auto max-w-7xl space-y-6 px-4 pb-8 sm:px-6">
        <Breadcrumb
          items={[{ label: 'خانه', href: '/' }, { label: 'محصولات' }]}
        />

        <SectionHeading
          title="محصولات هایپرمارکت مستر اُ"
          subtitle="فیلتر دسته‌بندی، برند، بازه قیمت، موجودی و مرتب‌سازی"
        />

        <ProductsCatalogClient
          categories={categories}
          brands={brands}
          products={products}
        />
      </div>
    </SkeletonDelay>
  )
}
