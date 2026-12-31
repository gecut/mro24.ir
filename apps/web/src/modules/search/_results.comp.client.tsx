"use client";

import { AltArrowLeft } from "@solar-icons/react-perf/category/arrows/Linear";
import Link from "next/link";

import { formatNumber } from "@/shared/lib";

import type { SearchResults as Results } from "./_suggestions.util";

import { SearchResultRow } from "./_result-row.comp.client";

export type SearchResultsProps = {
  activeIndex: number;
  listId: string;
  onHighlight: (index: number) => void;
  /** A link of the list is followed. */
  onLeave: () => void;
  onShowAll: () => void;
  results: Results;
};

/** The list under the live search. */
export function SearchResults({ activeIndex, listId, onHighlight, onLeave, onShowAll, results }: SearchResultsProps) {
  const { items, query, total } = results;

  return (
    <div
      // The one floating layer with a line and a soft edge, value for value as in the demo.
      className="absolute inset-x-0 top-full z-50 mt-2 overflow-hidden rounded-2xl bg-background p-2 [box-shadow:0_0_0_1px_rgb(0_0_0/0.08),0_20px_25px_-5px_rgb(0_0_0/0.1),0_8px_10px_-6px_rgb(0_0_0/0.1)]"
    >
      {items.length > 0 ? (
        <>
          <div className="flex items-center justify-between gap-2 px-2 pb-2 pt-1 text-[11px] font-bold text-muted">
            <span>
              {formatNumber(total)} نتیجه برای «{query}»
            </span>
            {total > items.length ? (
              <button
                className="inline-flex cursor-pointer items-center gap-1 text-primary transition-colors hover:text-foreground"
                onClick={onShowAll}
                type="button"
              >
                <span>مشاهده همه</span>
                <AltArrowLeft size={13} />
              </button>
            ) : null}
          </div>

          <ul
            aria-label="نتایج جستجوی محصولات"
            className="max-h-[min(60dvh,22rem)] space-y-1 overflow-y-auto scrollbar-none"
            id={listId}
            role="listbox"
          >
            {items.map((product, index) => (
              <SearchResultRow
                key={product.id}
                id={`${listId}-${index}`}
                isHighlighted={index === activeIndex}
                onHighlight={() => onHighlight(index)}
                onSelect={onLeave}
                product={product}
              />
            ))}
          </ul>

          <div className="mt-2 pt-1.5">
            <button
              className="flex min-h-10 w-full cursor-pointer items-center justify-center gap-1.5 rounded-[16px] bg-default/50 px-3 py-2 text-xs font-extrabold text-foreground transition-colors hover:bg-primary hover:text-primary-foreground"
              onClick={onShowAll}
              type="button"
            >
              <span>مشاهده همه نتایج ({formatNumber(total)} کالا)</span>
              <AltArrowLeft size={14} />
            </button>
          </div>
        </>
      ) : (
        <div className="flex flex-col items-center gap-2 px-3 py-6 text-center">
          <p className="text-xs font-extrabold text-foreground sm:text-sm">محصولی با عبارت «{query}» پیدا نشد</p>
          <p className="text-[11px] text-muted">نام کالا، برند یا دسته‌بندی دیگری را امتحان کنید.</p>
          <Link
            className="mt-1 inline-flex items-center gap-1 rounded-lg bg-primary px-3.5 py-2 text-xs font-bold text-primary-foreground transition-colors hover:bg-primary/90"
            href="/shop"
            onClick={onLeave}
          >
            <span>مشاهده همه محصولات</span>
            <AltArrowLeft size={13} />
          </Link>
        </div>
      )}
    </div>
  );
}
