import { BreadcrumbsSkeleton } from "@/shared/ui";

/** The path, the title and the strip of categories while they load. */
export function ListingHeadingSkeleton() {
  return (
    <div aria-hidden="true" className="motion-safe:animate-pulse">
      <BreadcrumbsSkeleton />
      <div className="bg-default/60 rounded-soft-sm mt-4 h-8 w-56" />
      <div className="mt-4 flex gap-2 overflow-hidden lg:mt-6 lg:gap-3">
        {Array.from({ length: 9 }, (_, index) => (
          <div key={index} className="bg-surface-secondary rounded-card aspect-square w-21 shrink-0 lg:w-auto lg:max-w-36 lg:flex-1" />
        ))}
      </div>
    </div>
  );
}

/** The ground of the filter panel; a phone has the filter button and the order there. */
export function ListingPanelSkeleton() {
  return <div aria-hidden="true" className="bg-surface-secondary rounded-surface h-44 lg:h-160" />;
}

/** Mirrors the toolbar and the product cards, so that loading shifts nothing. */
export function ListingResultsSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="در حال دریافت محصولات"
      className="page-loading-min-height @container min-w-0"
      role="group"
    >
      <span className="sr-only" role="status">
        در حال دریافت محصولات…
      </span>
      <div aria-hidden="true" className="motion-safe:animate-pulse">
        <div className="lg:bg-surface-secondary lg:rounded-card flex items-center justify-between gap-3 lg:p-3">
          <div className="bg-default/60 rounded-soft-sm h-6 w-24" />
          <div className="bg-default/40 rounded-soft hidden h-9 w-96 lg:block" />
        </div>
        <div className="grid grid-cols-2 gap-3 pt-4 @xl:gap-4 @2xl:grid-cols-3 @4xl:grid-cols-4">
          {Array.from({ length: 8 }, (_, index) => (
            <div key={index} className="@container">
              <div className="card-fluid bg-surface-secondary/40">
                <div className="bg-default/50 radius-inner aspect-square" />
                <div className="card-fluid-gap grid gap-1">
                  <div className="bg-default/60 rounded-soft-sm h-6" />
                  <div className="bg-default/40 rounded-soft-sm h-6 w-2/3" />
                  <div className="pt-2">
                    <div className="bg-default/30 rounded-soft h-9" />
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
