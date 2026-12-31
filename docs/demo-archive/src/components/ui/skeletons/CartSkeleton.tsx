import { Skeleton } from "@heroui/react";
import { ProductCardSkeleton } from "@/components/ui/skeletons/ProductCardSkeleton";

/**
 * Matches /cart: breadcrumb, heading, 2-column cart items, sticky summary card,
 * and suggested products row.
 */
export function CartSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="در حال بارگذاری سبد خرید"
      className="mx-auto max-w-7xl space-y-6 px-4 pb-28 sm:px-6 md:pb-10"
    >
      <Skeleton className="h-5 w-36 rounded-lg" />

      <div className="space-y-2">
        <Skeleton className="h-7 w-36 rounded-lg sm:h-8" />
        <Skeleton className="h-4 w-64 rounded-lg" />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:col-span-8 lg:content-start">
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={index}
              className="flex flex-col justify-between gap-4 rounded-2xl bg-default/60 p-4"
            >
              <div className="flex items-center gap-3.5">
                <Skeleton className="h-20 w-24 shrink-0 rounded-[8px]" />
                <div className="min-w-0 flex-1 space-y-2">
                  <Skeleton className="h-4 w-4/5 rounded-lg" />
                  <Skeleton className="h-3.5 w-1/2 rounded-lg" />
                  <Skeleton className="h-3.5 w-2/5 rounded-lg" />
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <Skeleton className="h-9 flex-1 rounded-[8px]" />
                <Skeleton className="size-9 shrink-0 rounded-[8px]" />
              </div>
            </div>
          ))}
        </div>

        <aside className="h-fit space-y-4 rounded-3xl bg-default/60 p-6 lg:col-span-4">
          <Skeleton className="h-6 w-32 rounded-lg" />
          <div className="space-y-3">
            <div className="flex justify-between">
              <Skeleton className="h-4 w-24 rounded-lg" />
              <Skeleton className="h-4 w-20 rounded-lg" />
            </div>
            <div className="flex justify-between">
              <Skeleton className="h-4 w-28 rounded-lg" />
              <Skeleton className="h-4 w-16 rounded-lg" />
            </div>
            <div className="flex justify-between pt-2">
              <Skeleton className="h-5 w-20 rounded-lg" />
              <Skeleton className="h-5 w-24 rounded-lg" />
            </div>
          </div>
          <Skeleton className="h-12 w-full rounded-lg" />
        </aside>
      </div>

      <section className="space-y-4 pt-4">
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
