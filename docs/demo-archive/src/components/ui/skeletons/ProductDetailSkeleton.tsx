import { Skeleton } from "@heroui/react";
import { ProductCardSkeleton } from "@/components/ui/skeletons/ProductCardSkeleton";

/**
 * Matches /products/[slug]: breadcrumb, product detail card, customer reviews,
 * and related products grid.
 */
export function ProductDetailSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="در حال بارگذاری جزئیات محصول"
      className="mx-auto max-w-7xl space-y-10 px-4 pb-8 sm:px-6"
    >
      <Skeleton className="h-5 w-56 rounded-lg" />

      <div className="grid grid-cols-1 gap-8 rounded-3xl bg-default/60 p-4 md:grid-cols-12">
        <div className="space-y-3 md:col-span-5">
          <Skeleton className="aspect-[4/3] w-full rounded-[20px]" />
          <div className="flex gap-2">
            {Array.from({ length: 3 }).map((_, index) => (
              <Skeleton key={index} className="h-16 w-20 rounded-lg" />
            ))}
          </div>
        </div>

        <div className="flex flex-col justify-between gap-6 md:col-span-7">
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <Skeleton className="h-7 w-20 rounded-lg" />
              <Skeleton className="h-7 w-24 rounded-lg" />
              <Skeleton className="h-7 w-24 rounded-lg" />
            </div>

            <Skeleton className="h-8 w-4/5 rounded-lg" />

            <div className="space-y-2 rounded-[20px] bg-background p-4">
              <Skeleton className="h-4 w-28 rounded-lg" />
              <Skeleton className="h-3.5 w-full rounded-lg" />
              <Skeleton className="h-3.5 w-5/6 rounded-lg" />
            </div>

            <div className="grid grid-cols-2 gap-2.5 rounded-[20px] bg-background p-3 sm:grid-cols-3">
              <Skeleton className="h-16 w-full rounded-[8px]" />
              <Skeleton className="h-16 w-full rounded-[8px]" />
              <Skeleton className="col-span-2 h-16 w-full rounded-[8px] sm:col-span-1" />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 rounded-[20px] bg-background p-3">
            <Skeleton className="h-7 w-32 rounded-lg" />
            <div className="flex w-full items-center gap-2 sm:w-auto sm:gap-3">
              <Skeleton className="h-11 w-28 rounded-[8px] sm:w-36" />
              <Skeleton className="h-11 flex-1 rounded-[8px] sm:w-44 sm:flex-initial" />
              <Skeleton className="size-11 shrink-0 rounded-[8px]" />
            </div>
          </div>
        </div>
      </div>

      {/* نظرات مشتریان */}
      <section className="space-y-4 rounded-3xl bg-default/60 p-6">
        <Skeleton className="h-6 w-36 rounded-lg" />
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {Array.from({ length: 2 }).map((_, index) => (
            <div key={index} className="space-y-2 rounded-lg bg-background p-4">
              <div className="flex justify-between">
                <Skeleton className="h-4 w-24 rounded-lg" />
                <Skeleton className="h-4 w-16 rounded-lg" />
              </div>
              <Skeleton className="h-3.5 w-full rounded-lg" />
              <Skeleton className="h-3.5 w-3/4 rounded-lg" />
            </div>
          ))}
        </div>
      </section>

      {/* محصولات مشابه */}
      <section className="space-y-5">
        <Skeleton className="h-6 w-48 rounded-lg" />
        <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <ProductCardSkeleton key={index} />
          ))}
        </div>
      </section>
    </div>
  );
}
