import { BRAND_NAME } from "@/shared/lib";
import { Breadcrumbs } from "@/shared/ui";

/** Mirrors the magazine index: what is known of every view stands as text, the rest as the shapes of its cards. */
export function BlogListSkeleton() {
  return (
    <div
      aria-busy="true"
      className="site-container page-loading-min-height pt-header-clear pb-section"
    >
      <span className="sr-only" role="status">
        در حال دریافت مقاله‌ها…
      </span>
      <Breadcrumbs items={[{ label: "خانه", href: "/" }, { label: "مجله" }]} />
      <div className="mt-6 flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="type-page-title text-balance">مجله {BRAND_NAME}</p>
          <p className="type-body text-muted mt-1 max-w-xl text-pretty">
            راهنمای انتخاب، نکته‌های نگهداری و تازه‌های فروشگاه.
          </p>
        </div>
        <div aria-hidden="true" className="type-label bg-surface-secondary rounded-soft-sm w-20 py-2">
          <div className="h-lh" />
        </div>
      </div>
      <div
        aria-hidden="true"
        className="bg-surface-secondary rounded-card mt-5 flex flex-col gap-3 p-3 sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="flex gap-2 overflow-hidden">
          {[0, 1, 2, 3].map((index) => (
            <div key={index} className="bg-surface rounded-soft min-h-control-sm w-24 shrink-0" />
          ))}
        </div>
        <div className="bg-surface rounded-soft min-h-control sm:w-72 sm:shrink-0" />
      </div>
      {/* The editor's pick, then the grid. */}
      <div
        aria-hidden="true"
        className="mt-5 grid grid-cols-2 gap-3 motion-safe:animate-pulse sm:gap-4 md:grid-cols-3"
      >
        <div className="bg-surface-secondary rounded-card col-span-full h-64 sm:h-80 lg:h-112" />
        {Array.from({ length: 6 }, (_, index) => (
          <div key={index} className="bg-surface-secondary rounded-card h-64 sm:h-72 lg:h-88" />
        ))}
      </div>
    </div>
  );
}
