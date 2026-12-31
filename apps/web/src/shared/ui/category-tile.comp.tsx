import { cn } from "@heroui/styles";
import Link from "next/link";

import type { MediaLike } from "./cdn-image.comp.client";

import { CdnImage } from "./cdn-image.comp.client";

export type CategoryTileProps = {
  className?: string;
  href: string;
  image: MediaLike | null;
  isCurrent?: boolean;
  /** For the browser to choose a file: how wide the picture is drawn. */
  sizes: string;
  title: string;
};

/** A category as a square: its picture with the name under it, both on one soft ground. The name may take two lines. */
export function CategoryTile({ className, href, image, isCurrent = false, sizes, title }: CategoryTileProps) {
  return (
    <Link
      aria-current={isCurrent ? "page" : undefined}
      className={cn(
        "group/tile bg-surface-secondary/70 pointer-fine:hover:bg-surface-secondary aria-[current=page]:bg-accent-soft rounded-card duration-fast ease-standard flex aspect-square flex-col items-center gap-1 p-1.5 transition-[background-color,transform] active:scale-[0.98] motion-reduce:active:scale-100 sm:p-2.5",
        className,
      )}
      href={href}
    >
      <span className="relative min-h-0 w-full flex-1">
        <CdnImage alt="" className="object-contain" fallbackType="product" fill media={image} sizes={sizes} variant="card" />
      </span>
      <span className="type-label group-aria-[current=page]/tile:text-accent line-clamp-2 max-w-full text-center wrap-anywhere">{title}</span>
    </Link>
  );
}
