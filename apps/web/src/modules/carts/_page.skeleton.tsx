import { CartTitle } from "./_title.comp";

/** Mirrors the cart (title, lines, summary). It stands from the click until the cart is there, so nothing changes in between. */
export function CartPageSkeleton() {
  return (
    <div aria-busy="true" className="page-loading-min-height pt-header-clear pb-section">
      <div className="site-container">
        <span className="sr-only" role="status">
          در حال دریافت سبد خرید…
        </span>
        <header className="mb-6 grid gap-1">
          <CartTitle />
          <div aria-hidden="true" className="min-h-control-sm flex items-center motion-safe:animate-pulse">
            <div className="bg-surface-secondary rounded-soft-sm h-5 w-40" />
          </div>
        </header>
        <div aria-hidden="true" className="grid items-start gap-6 motion-safe:animate-pulse lg:grid-cols-12" data-page-frame="">
          <div className="grid gap-3 md:grid-cols-2 lg:col-span-8">
            {[0, 1].map((index) => (
              <div key={index} className="bg-surface-secondary rounded-card h-50" />
            ))}
          </div>
          <div className="bg-surface-secondary rounded-surface h-96 lg:col-span-4" />
        </div>
      </div>
    </div>
  );
}
