import { ProductShelf } from '@/components/features/products/ProductShelf'
import { SectionHeading } from '@/components/ui/SectionHeading'
import type { Product } from '@/types/product'

interface BestSellersSectionProps {
  products: Product[]
}

export function BestSellersSection({ products }: BestSellersSectionProps) {
  return (
    <section
      aria-label="محصولات پرفروش اخیر"
      className="section-animate mx-auto max-w-7xl space-y-6"
    >
      <div className="px-4 sm:px-6">
        <SectionHeading
          title="محصولات پرفروش اخیر"
          subtitle="کالاهایی که بیشترین تکرار خرید را در هفته گذشته داشته‌اند"
          actionHref="/products"
          actionLabel="همه پرفروش‌ها"
        />
      </div>

      <ProductShelf products={products} mobileLayout="scroll" rows={2} />
    </section>
  )
}
