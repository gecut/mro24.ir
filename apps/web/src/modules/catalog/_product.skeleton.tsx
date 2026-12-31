import { BreadcrumbsSkeleton } from "@/shared/ui";

export function ProductPageSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="در حال دریافت محصول"
      className="site-container pt-header-clear pb-section"
    >
      <span className="sr-only" role="status">
        در حال دریافت محصول…
      </span>
      <div aria-hidden="true" className="motion-safe:animate-pulse">
        <BreadcrumbsSkeleton className="mb-6" />

        <div className="bg-surface-secondary rounded-surface grid items-start gap-5 p-4 lg:grid-cols-12 lg:gap-8 lg:p-5" data-page-frame="">
          <div className="bg-accent/5 rounded-card aspect-4/3 lg:col-span-5" />
          <div className="grid min-w-0 gap-4 lg:col-span-7">
            <div className="flex gap-2">
              <div className="bg-surface rounded-soft h-8 w-24" />
              <div className="bg-surface rounded-soft h-8 w-28" />
            </div>
            <div className="type-section-title lg:type-page-title bg-surface rounded-soft h-lh w-3/4" />
            <div className="bg-surface rounded-card h-36" />
            <div className="bg-surface rounded-card h-32 sm:h-20" />
          </div>
        </div>
        <div className="bg-surface-secondary rounded-surface mt-6 h-40" />
      </div>
    </div>
  );
}
