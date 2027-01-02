/** Mirrors an article: the path, then its panel with the title, the picture and the text. */
export function ArticleSkeleton() {
  return (
    <div aria-busy="true" className="skeleton-delay mx-auto min-h-svh max-w-5xl space-y-10 px-4 pb-8 sm:px-6" role="status">
      <span className="sr-only">در حال بارگذاری</span>
      <div aria-hidden="true" className="h-4 w-40 rounded-lg bg-default motion-safe:animate-pulse" />
      <div aria-hidden="true" className="rounded-3xl bg-default/60 p-6" data-page-frame="">
        <div className="space-y-6 motion-safe:animate-pulse">
          <div className="h-6 w-44 rounded-lg bg-background" />
          <div className="h-8 w-4/5 rounded-lg bg-background" />
          <div className="aspect-[16/9] max-h-96 w-full rounded-lg bg-background" />
          <div className="h-20 rounded-lg bg-background" />
        </div>
      </div>
    </div>
  );
}
