import { Skeleton } from "@heroui/react";

import { ProductCardSkeleton } from "./product-card.skeleton";

/** The categories while they load. */
export function ListingStripSkeleton() {
  return (
    <div aria-hidden="true" className="skeleton-delay flex gap-2 overflow-hidden lg:grid lg:grid-cols-8 lg:gap-3">
      {Array.from({ length: 8 }, (_, index) => (
        <Skeleton key={index} className="aspect-square w-20 shrink-0 rounded-xl sm:w-24 sm:rounded-2xl lg:w-full" />
      ))}
    </div>
  );
}

/** The filters beside the products while they load. */
export function ListingFiltersSkeleton() {
  return (
    <aside aria-hidden="true" className="skeleton-delay hidden h-fit space-y-5 rounded-2xl bg-default/60 p-5 lg:col-span-3 lg:block">
      <div className="space-y-2">
        <Skeleton className="h-4 w-28 rounded-lg" />
        <Skeleton className="h-11 w-full rounded-lg" />
      </div>
      <div className="space-y-2.5">
        <Skeleton className="h-4 w-20 rounded-lg" />
        <div className="flex flex-wrap gap-2">
          {Array.from({ length: 6 }, (_, index) => <Skeleton key={index} className="h-9 w-20 rounded-lg" />)}
        </div>
      </div>
      <Skeleton className="h-24 w-full rounded-lg" />
      <div className="space-y-2">
        <Skeleton className="h-10 w-full rounded-lg" />
        <Skeleton className="h-10 w-full rounded-lg" />
      </div>
      <Skeleton className="h-10 w-full rounded-lg" />
    </aside>
  );
}

/** The order and the products while they load. */
export function ListingResultsSkeleton() {
  return (
    <div aria-busy="true" aria-label="در حال بارگذاری محصولات" className="skeleton-delay space-y-5 lg:col-span-9" role="status">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-default/60 p-4" data-page-frame="">
        <div className="flex flex-wrap items-center gap-2">
          {Array.from({ length: 5 }, (_, index) => <Skeleton key={index} className="h-9 w-20 rounded-lg" />)}
        </div>
        <Skeleton className="h-5 w-16 rounded-lg" />
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4 xl:grid-cols-4">
        {Array.from({ length: 8 }, (_, index) => <ProductCardSkeleton key={index} />)}
      </div>
    </div>
  );
}
