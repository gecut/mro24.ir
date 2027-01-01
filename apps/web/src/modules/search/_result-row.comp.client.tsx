"use client";

import Link from "next/link";

import { cardPrice, formatNumber } from "@/shared/lib";
import { useCardPrices } from "@/shared/lib/client";
import { CdnImage, Price } from "@/shared/ui";

import type { ProductCard } from "./_suggestions.util";

export type SearchResultRowProps = {
  id: string;
  isHighlighted: boolean;
  onHighlight: () => void;
  onSelect: () => void;
  product: ProductCard;
};

/** One product of the live search: an option of the list that opens the product. */
export function SearchResultRow({ id, isHighlighted, onHighlight, onSelect, product }: SearchResultRowProps) {
  const price = cardPrice(useCardPrices(product));

  return (
    <li aria-selected={isHighlighted} id={id} role="option">
      <Link
        className={`flex items-center justify-between gap-3 rounded-[16px] p-2 transition-colors ${
          isHighlighted ? "bg-default/70" : "hover:bg-default/50"
        }`}
        href={`/shop/${product.slug}`}
        onClick={onSelect}
        onMouseEnter={onHighlight}
        // The keyboard walks the list from the field.
        tabIndex={-1}
      >
        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          <div className="relative size-12 shrink-0 overflow-hidden rounded-[8px] bg-default/40">
            <CdnImage alt="" className="object-contain p-1" fallbackType="product" fill media={product.image} sizes="48px" variant="thumbnail" />
          </div>

          <div className="min-w-0 flex-1 space-y-0.5">
            <p className="truncate text-xs font-extrabold text-foreground sm:text-[13px]">{product.title}</p>
            {product.brand ? <p className="truncate text-[11px] text-muted">{product.brand.title}</p> : null}
          </div>
        </div>

        <div className="flex shrink-0 flex-col items-end gap-0.5 text-left">
          {product.inStock && price ? (
            <>
              <Price amount={price.amount} className="text-xs font-black text-foreground" />
              {price.baseAmount === null ? null : (
                <span className="text-[10px] font-bold text-muted line-through tabular-nums">{formatNumber(price.baseAmount)}</span>
              )}
            </>
          ) : (
            <span className="rounded-md bg-red-600 px-2 py-0.5 text-[10px] font-bold text-white">ناموجود</span>
          )}
        </div>
      </Link>
    </li>
  );
}
