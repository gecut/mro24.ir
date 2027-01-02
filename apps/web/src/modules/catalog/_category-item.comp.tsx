import { CdnImage } from "@/shared/ui";

import type { AwaitedCatalogFacets } from "./awaited.types";

export type Category = Pick<AwaitedCatalogFacets["categories"][number], "id" | "image" | "slug" | "title">;

type CategoryItemProps = { category: Category; isActive?: boolean; isStrip?: boolean };

/** The square of a category: its picture and its name. */
export function CategoryItem({ category, isActive = false, isStrip = false }: CategoryItemProps) {
  return (
    <div
      className={`flex aspect-square flex-col items-center justify-center gap-1.5 rounded-xl py-1 text-center transition-[background-color,scale] duration-160 ease-[cubic-bezier(0.23,1,0.32,1)] sm:rounded-2xl ${
        isActive ? "scale-[1.03] bg-primary/5" : "bg-default/40 hover:bg-default/70"
      } ${isStrip ? "w-20 shrink-0 sm:w-24 sm:p-2 lg:w-full lg:p-2.5" : "w-full sm:p-2.5 md:p-3 lg:p-2.5"}`}
    >
      <div
        className={`relative mx-auto flex items-center justify-center ${
          isStrip ? "size-16 sm:size-18 lg:size-16 xl:size-18" : "size-12 sm:size-20 md:size-22 lg:size-16 xl:size-20"
        }`}
      >
        {category.image ? (
          <CdnImage
            alt=""
            className="object-contain object-center"
            fill
            media={category.image}
            showSkeleton={false}
            sizes="(max-width: 640px) 64px, (max-width: 1024px) 96px, 88px"
            variant="thumbnail"
          />
        ) : null}
      </div>
      <span
        className={`line-clamp-2 text-[10px] leading-snug transition-colors sm:text-xs md:text-sm lg:text-xs ${
          isActive ? "font-black text-primary" : "font-bold text-foreground"
        }`}
      >
        {category.title}
      </span>
    </div>
  );
}

