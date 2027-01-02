import { Skeleton } from "@heroui/react";

import { ProductCardSkeleton } from "@/modules/catalog";

/** The top of the home page while it loads: the pictures, the eight categories and one band of products. */
export function LandingPageSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="در حال بارگذاری"
      className="skeleton-delay min-h-svh space-y-8 pb-6 md:space-y-12 lg:space-y-16"
      role="status"
    >
      <div className="mx-auto max-w-7xl px-4 pt-4 sm:px-6">
        <div data-page-frame="">
          <Skeleton className="aspect-[21/10] w-full rounded-2xl sm:rounded-3xl" />
        </div>
      </div>

      <div className="mx-auto grid max-w-7xl grid-cols-4 gap-x-1.5 gap-y-3 px-4 sm:gap-3 sm:px-6 md:gap-4 lg:grid-cols-8 lg:gap-3">
        {Array.from({ length: 8 }, (_, index) => <Skeleton key={index} className="aspect-square w-full rounded-xl sm:rounded-2xl" />)}
      </div>

      <div className="mx-auto grid max-w-7xl grid-flow-col gap-3 overflow-hidden px-4 auto-cols-[calc((100%-1.5rem)/2.5)] sm:auto-cols-[calc((100%-2rem)/2.8)] sm:px-6 md:auto-cols-[calc((100%-3rem)/3.2)] md:gap-4 lg:auto-cols-[calc((100%-4rem)/5)]">
        {Array.from({ length: 5 }, (_, index) => <ProductCardSkeleton key={index} />)}
      </div>
    </div>
  );
}
