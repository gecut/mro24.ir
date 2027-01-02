import { Skeleton } from "@heroui/react";

/**
 * Mirrors the first step beside the summary.
 * `atOnce` for a second read of the checkout, which takes the place of what was to be seen: a wait would blink.
 */
export function CheckoutPageSkeleton({ atOnce = false }: { atOnce?: boolean }) {
  return (
    <div aria-busy="true" aria-label="در حال بارگذاری تسویه‌حساب" className={`grid grid-cols-1 gap-6 lg:grid-cols-12 ${atOnce ? "" : "skeleton-delay"}`} role="status">
      <div className="space-y-6 lg:col-span-8" data-page-frame="">
        <section className="space-y-5 rounded-3xl bg-default/60 p-5">
          <div className="space-y-3">
            <Skeleton className="h-5 w-28 rounded-lg" />
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Skeleton className="h-12 w-full rounded-[16px]" />
              <Skeleton className="h-12 w-full rounded-[16px]" />
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <Skeleton className="h-5 w-36 rounded-lg" />
              <Skeleton className="h-10 w-32 rounded-[16px]" />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Skeleton className="h-24 w-full rounded-[16px]" />
              <Skeleton className="h-24 w-full rounded-[16px]" />
            </div>
          </div>
        </section>

        <section className="space-y-3 rounded-3xl bg-default/60 p-5">
          <Skeleton className="h-5 w-32 rounded-lg" />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Skeleton className="h-28 w-full rounded-[16px]" />
          </div>
        </section>

        <section className="space-y-3 rounded-3xl bg-default/60 p-5">
          <Skeleton className="h-5 w-40 rounded-lg" />
          <Skeleton className="h-24 w-full rounded-[16px]" />
        </section>
      </div>

      <aside className="h-fit space-y-5 rounded-3xl bg-default/60 p-6 lg:col-span-4">
        <Skeleton className="h-6 w-28 rounded-lg" />
        <div className="space-y-2">
          {[0, 1, 2].map((index) => (
            <Skeleton key={index} className="h-10 w-full rounded-lg" />
          ))}
        </div>
        <div className="flex gap-2">
          <Skeleton className="h-11 flex-1 rounded-lg" />
          <Skeleton className="h-11 w-20 rounded-lg" />
        </div>
        <div className="space-y-2.5">
          <div className="flex justify-between">
            <Skeleton className="h-4 w-20 rounded-lg" />
            <Skeleton className="h-4 w-20 rounded-lg" />
          </div>
          <div className="flex justify-between">
            <Skeleton className="h-4 w-24 rounded-lg" />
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
