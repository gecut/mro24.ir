"use client";

import type { ReactNode } from "react";

import Link from "next/link";

import { useOverlay } from "@/shared/ui";

import { quickViewOverlay, type QuickViewTarget } from "./_quick-view-overlay.util";

type CardLinkProps = { children: ReactNode; className: string; product: QuickViewTarget };

/**
 * The link of a card. A plain press opens the quick view over the list; a press with a key or the middle button opens the
 * page, as for every link, and so does a browser without scripts. The page loads ahead from the sheet, not from here.
 */
export function CardLink({ children, className, product }: CardLinkProps) {
  const { openOverlay } = useOverlay();

  return (
    <Link
      aria-haspopup="dialog"
      className={className}
      href={`/shop/${product.slug}`}
      onClick={(event) => {
        if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
        event.preventDefault();
        openOverlay(quickViewOverlay(product));
      }}
      prefetch={false}
      title={product.title}
    >
      {children}
    </Link>
  );
}
