import { Skeleton } from "@heroui/react";

/** Mirrors a legal page: the path, then the one panel of its text. */
export function LegalPageSkeleton() {
  return (
    <div aria-busy="true" className="skeleton-delay mx-auto min-h-svh max-w-5xl space-y-8 px-4 pb-8 sm:px-6" role="status">
      <span className="sr-only">در حال بارگذاری</span>
      <Skeleton aria-hidden="true" className="h-4 w-40 rounded-lg" />
      <div aria-hidden="true" data-page-frame="">
        <Skeleton className="h-[420px] w-full rounded-3xl" />
      </div>
    </div>
  );
}
