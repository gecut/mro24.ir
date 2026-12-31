import { BreadcrumbsSkeleton } from "@/shared/ui";

/** Mirrors an article: the path, then one grey panel with the title, the picture, the summary and the text. */
export function BlogPostSkeleton() {
  return (
    <div
      aria-busy="true"
      className="site-container page-loading-min-height pt-header-clear pb-section"
    >
      <span className="sr-only" role="status">
        در حال دریافت مقاله…
      </span>
      <div aria-hidden="true" className="motion-safe:animate-pulse">
        <BreadcrumbsSkeleton />
        <div className="bg-surface-secondary rounded-surface mt-6 grid gap-6 p-4 sm:p-6 lg:p-block" data-page-frame="">
          <div className="grid gap-4">
            <div className="type-label bg-default rounded-soft-sm w-44 py-1.5">
              <div className="h-lh" />
            </div>
            {/* A title takes two lines on a phone. */}
            <div className="type-page-title bg-default rounded-soft-sm w-4/5">
              <div className="h-lh" />
              <div className="h-lh md:hidden" />
            </div>
          </div>
          <div className="rounded-card bg-default aspect-video max-h-96 w-full" />
          <div className="bg-surface rounded-card h-20" />
          <div className="grid max-w-176 gap-3">
            {Array.from({ length: 6 }, (_, index) => (
              <div key={index} className="bg-default rounded-soft-sm h-5 last:w-1/2" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
