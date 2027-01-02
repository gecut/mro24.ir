import { Skeleton } from "@heroui/react";

/**
 * Mirrors the lines and the summary. It stands from the click until the cart is there.
 * `atOnce` for the cart itself, which takes over from the skeleton before it: a second wait would blink.
 */
export function CartPageSkeleton({ atOnce = false }: { atOnce?: boolean }) {
  return (
    <div aria-busy="true" aria-label="در حال بارگذاری سبد خرید" className={`grid grid-cols-1 gap-6 lg:grid-cols-12 ${atOnce ? "" : "skeleton-delay"}`} role="status">
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:col-span-8 lg:content-start" data-page-frame="">
        <div className="flex flex-col justify-between gap-4 rounded-2xl bg-default/60 p-4">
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
  );
}
