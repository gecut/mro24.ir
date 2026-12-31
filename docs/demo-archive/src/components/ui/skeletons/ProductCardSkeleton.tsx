import { Skeleton } from "@heroui/react";

interface ProductCardSkeletonProps {
  surfaceClassName?: string;
}

/**
 * Matches ProductCard geometry so loading states prevent layout shift across
 * shelves, catalog grids, wishlist, and related product sections.
 */
export function ProductCardSkeleton({
  surfaceClassName = "bg-default/60",
}: ProductCardSkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={`flex h-full flex-col gap-2.5 rounded-xl p-2 sm:rounded-2xl sm:p-2.5 lg:gap-2 ${surfaceClassName}`}
    >
      <div className="space-y-2">
        <Skeleton className="aspect-square w-full rounded-[10px] sm:aspect-[4/3] sm:rounded-[14px]" />

        <div className="space-y-2">
          <div className="space-y-1.5">
            <Skeleton className="h-3.5 w-full rounded-lg" />
            <Skeleton className="h-3.5 w-3/4 rounded-lg" />
          </div>
          <Skeleton className="h-4 w-2/5 rounded-lg" />
        </div>
      </div>

      <Skeleton className="mt-auto h-9 w-full rounded-[10px] sm:rounded-[14px]" />
    </div>
  );
}
