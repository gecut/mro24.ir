import { Skeleton } from "@heroui/react";

/**
 * Matches /dashboard: breadcrumb, heading, 5-tab bar, 2-card flex overview stats,
 * recent orders summary, and registered delivery addresses.
 */
export function DashboardSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="در حال بارگذاری داشبورد کاربری"
      className="mx-auto max-w-7xl space-y-6 px-4 pb-8 sm:px-6"
    >
      <Skeleton className="h-5 w-40 rounded-lg" />

      <div className="space-y-2">
        <Skeleton className="h-7 w-44 rounded-lg sm:h-8" />
        <Skeleton className="h-4 w-72 rounded-lg" />
      </div>

      {/* نوار تب‌ها */}
      <div className="flex items-center gap-2 overflow-hidden rounded-2xl bg-default/60 p-2.5">
        {Array.from({ length: 5 }).map((_, index) => (
          <Skeleton
            key={index}
            className="h-11 w-28 shrink-0 rounded-[14px] md:flex-1"
          />
        ))}
      </div>

      {/* دو کارت آمار کنار هم */}
      <div className="flex items-stretch gap-3 sm:gap-4">
        <div className="flex flex-1 flex-col items-center gap-2.5 rounded-3xl bg-default/60 p-5 sm:p-6">
          <Skeleton className="h-4 w-24 rounded-lg" />
          <Skeleton className="h-8 w-28 rounded-lg" />
        </div>
        <div className="flex flex-1 flex-col items-center gap-2.5 rounded-3xl bg-default/60 p-5 sm:p-6">
          <Skeleton className="h-4 w-28 rounded-lg" />
          <Skeleton className="h-8 w-24 rounded-lg" />
        </div>
      </div>

      {/* خلاصه سفارش‌ها و آدرس‌های ثبت‌شده */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="space-y-3 rounded-3xl bg-default/60 p-5 sm:p-6">
          <Skeleton className="h-5 w-40 rounded-lg" />
          <div className="space-y-2.5">
            {Array.from({ length: 3 }).map((_, index) => (
              <Skeleton key={index} className="h-16 w-full rounded-[16px] sm:rounded-lg" />
            ))}
          </div>
        </div>

        <div className="space-y-3 rounded-3xl bg-default/60 p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <Skeleton className="h-5 w-44 rounded-lg" />
            <Skeleton className="h-9 w-28 rounded-lg" />
          </div>
          <div className="space-y-3">
            {Array.from({ length: 2 }).map((_, index) => (
              <Skeleton key={index} className="h-24 w-full rounded-[16px] sm:rounded-lg" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
