"use client";

import { Button } from "@heroui/react";
import { cn } from "@heroui/styles";
import { ArrowLeft } from "@solar-icons/react-perf/category/arrows/Linear";
import { TrashBinTrash } from "@solar-icons/react-perf/category/ui/Linear";
import Link from "next/link";

import { formatNumber } from "@/shared/lib";
import {
  CdnImage,
  CodeText,
  Money,
  QuantityStepper,
  StatusRegion,
  TextButton,
} from "@/shared/ui";

import type { CartLine } from "./_lines.feature.client";

export type CartItemRowProps = Pick<CartLine, "discountText" | "isPending" | "item" | "nextTier" | "normalUnitPrice"> & {
  /** The last failed change of this line, shown under it. */
  error?: string | null;
  onQuantityChange: (next: number) => void;
  onRemove: () => void;
};

/**
 * One product of the cart as a light card: what it is and costs above, its count and the bin below. When a quantity break is
 * ahead, one line names it and offers to reach it in one press.
 */
export function CartItemRow({
  discountText,
  error = null,
  isPending,
  item,
  nextTier,
  normalUnitPrice,
  onQuantityChange,
  onRemove,
}: CartItemRowProps) {
  const productHref = `/shop/${item.product.slug}`;

  return (
    <article
      aria-busy={isPending}
      className={cn(
        "bg-surface-secondary rounded-card duration-fast ease-standard flex h-full flex-col justify-between gap-4 p-4 transition-opacity",
        isPending && "pointer-events-none opacity-60",
      )}
    >
      <div className="flex items-start gap-3.5">
        <Link
          className="bg-accent/5 rounded-soft relative block h-20 w-24 shrink-0 overflow-hidden"
          href={productHref}
          tabIndex={-1}
        >
          <CdnImage
            alt={item.product.image?.alt ?? item.product.title}
            className="object-contain p-1.5"
            fallbackType="product"
            fill
            media={item.product.image}
            sizes="96px"
            variant="thumbnail"
          />
        </Link>

        <div className="grid min-w-0 flex-1 gap-1">
          <Link
            className="type-body text-foreground pointer-fine:hover:text-accent min-h-control-sm duration-fast ease-standard flex min-w-0 items-center font-semibold transition-colors"
            href={productHref}
          >
            <span className="line-clamp-2">{item.product.title}</span>
          </Link>

          <p className="type-caption text-muted flex min-w-0 flex-wrap items-center gap-x-1.5">
            <span>{item.variant.title}</span>
            {item.variant.sku ? (
              <>
                <span aria-hidden="true">·</span>
                <bdi className="whitespace-nowrap" dir="ltr">
                  <CodeText>{item.variant.sku}</CodeText>
                </bdi>
              </>
            ) : null}
          </p>

          <p className="type-caption flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <span className="text-accent font-semibold tabular-nums">
              قیمت: <Money amount={item.unitPrice} />
            </span>
            {normalUnitPrice === null ? null : (
              <>
                <del className="text-muted tabular-nums">
                  <span className="sr-only">قیمت پیش از تخفیف </span>
                  {formatNumber(normalUnitPrice)}
                </del>
                {discountText ? (
                  // A sale takes the red of every discount; a quantity price stays in the brand colour.
                  <span className={cn("font-semibold", item.pricingSource === "sale" ? "text-sale" : "text-accent")}>
                    {discountText}
                  </span>
                ) : null}
              </>
            )}
          </p>
        </div>
      </div>

      <div className="grid gap-3">
        {nextTier ? (
          <div className="bg-surface type-caption rounded-soft flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-3 py-1.5">
            <p className="text-foreground">
              {formatNumber(nextTier.missingQuantity)} عدد دیگر تا{" "}
              <span className="text-accent font-semibold">
                تخفیف {formatNumber(nextTier.discountPercent)}٪
                {nextTier.isFromNormalPrice ? " از قیمت اصلی" : ""}
              </span>
            </p>
            <TextButton
              className="text-accent min-h-control-sm inline-flex shrink-0 cursor-pointer items-center gap-1 font-semibold"
              isPending={isPending}
              onPress={() => onQuantityChange(nextTier.targetQuantity)}
              type="button"
            >
              رساندن به {formatNumber(nextTier.targetQuantity)} عدد
              <ArrowLeft aria-hidden="true" className="size-4" />
            </TextButton>
          </div>
        ) : null}

        <p className="type-caption text-muted flex items-center justify-between gap-3">
          جمع این کالا
          <strong className="type-body text-foreground font-semibold">
            <Money amount={item.lineTotal} />
          </strong>
        </p>

        {/* The bin takes the whole line off, so less stops at one. The error sits in the same block, and an empty live region adds no gap. */}
        <div>
          <div className="flex items-center gap-1.5">
            <Button
              aria-label={`حذف ${item.product.title} از سبد`}
              className="bg-ink text-ink-foreground pointer-fine:hover:bg-danger rounded-soft h-control min-w-control w-control shrink-0"
              isIconOnly
              isPending={isPending}
              onPress={() => onRemove()}
              type="button"
              variant="ghost"
            >
              <TrashBinTrash aria-hidden="true" className="size-4.5" />
            </Button>
            <QuantityStepper
              className="flex-1"
              isPending={isPending}
              label={`تعداد ${item.product.title}`}
              onChange={onQuantityChange}
              value={item.quantity}
            />
          </div>
          <StatusRegion
            className={error ? "mt-2" : undefined}
            message={error ? { text: error, tone: "danger" } : null}
          />
        </div>
      </div>
    </article>
  );
}
