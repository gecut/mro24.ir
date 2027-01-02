import { Skeleton } from "@heroui/react";

/** As high as the `h1` of the page at every width: one line of its type. */
const heading = (
  <div className="text-lg sm:text-[clamp(1.25rem,1.2vw+0.85rem,1.625rem)]">
    <Skeleton className="h-[1lh] w-44 rounded-lg" />
  </div>
);

const card = "h-[250px] rounded-2xl sm:h-[300px] md:h-[330px] lg:h-[350px]";

/** Mirrors the magazine: the path, the title, the row of popular articles, then the grid of all of them. */
export function ArticleListSkeleton() {
  return (
    <div aria-busy="true" className="skeleton-delay mx-auto min-h-svh max-w-7xl space-y-8 px-4 pb-8 sm:px-6" role="status">
      <span className="sr-only">در حال بارگذاری</span>
      <div aria-hidden="true" className="space-y-8">
        <Skeleton className="h-4 w-40 rounded-lg" />
        <div className="space-y-12">
          <div className="space-y-5">
            {heading}
            <div className="flex gap-3 overflow-hidden sm:gap-4" data-page-frame="">
              {[0, 1, 2].map((index) => (
                <Skeleton
                  key={index}
                  className={`w-[calc((100%-0.75rem)/1.5)] shrink-0 sm:w-[calc((100%-1rem)/1.5)] md:w-[calc((100%-2rem)/2.25)] lg:w-[calc((100%-2rem)/3)] ${card}`}
                />
              ))}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3">
            {[0, 1, 2, 3, 4, 5].map((index) => (
              <Skeleton key={index} className={card} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
