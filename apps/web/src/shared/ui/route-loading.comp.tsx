/** Route-level loading skeleton; screen readers hear «در حال بارگذاری». */
export function RouteLoading() {
  return (
    <div aria-busy="true" className="skeleton-delay mx-auto min-h-svh max-w-7xl px-4 pb-8 sm:px-6" role="status">
      <span className="sr-only">در حال بارگذاری</span>
      <div aria-hidden="true" className="space-y-8 motion-safe:animate-pulse">
        <div className="h-4 w-40 rounded-lg bg-default" />
        <div className="h-[250px] rounded-3xl bg-default/60 sm:h-[350px]" />
        <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((index) => (
            <div key={index} className="h-[250px] rounded-2xl bg-default/60 sm:h-[300px]" />
          ))}
        </div>
      </div>
    </div>
  );
}
