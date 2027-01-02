import { Skeleton } from "@heroui/react";

/** The dashboard while its data loads: the path, the title, the tabs, and one panel, because the address decides which tab opens. */
export function DashboardSkeleton() {
  return (
    <div aria-busy="true" aria-label="در حال بارگذاری داشبورد کاربری" className="skeleton-delay mx-auto min-h-svh max-w-7xl space-y-6 px-4 pb-8 sm:px-6" role="status">
      <Skeleton className="h-4 w-40 rounded-lg" />

      <div className="text-lg sm:text-[clamp(1.25rem,1.2vw+0.85rem,1.625rem)]">
        <Skeleton className="h-[1lh] w-44 rounded-lg" />
      </div>

      <div className="flex items-center gap-1.5 overflow-hidden rounded-2xl bg-default/60 p-2 sm:gap-2 sm:p-2.5" data-page-frame="">
        {Array.from({ length: 5 }, (_, index) => (
          <Skeleton key={index} className="h-11 w-28 shrink-0 rounded-[14px] md:flex-1" />
        ))}
      </div>

      <Skeleton className="h-[420px] w-full rounded-3xl" />
    </div>
  );
}
