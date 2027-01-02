"use client";

import { Button } from "@heroui/react";
import { Shop } from "@solar-icons/react-perf/category/shopping/Linear";
import Link from "next/link";
import { type ReactNode, useState } from "react";

import { formatNumber } from "@/shared/lib";
import { CdnImage, Price, QuantityCounter, useOverlay } from "@/shared/ui";

import type { AwaitedProduct } from "./awaited.types";
import type { ProductPurchase } from "./product-purchase.feature.client";

import { CardBadge } from "./_card-badge.comp";
import { plainText } from "./_plain-text.util";
import { ProductHeart } from "./_product-heart.comp.client";
import { StockBell } from "./_stock-bell.comp.client";

export type QuickViewPartProps = {
  product: AwaitedProduct;
  /** Null when no variant is on sale. */
  purchase: null | ProductPurchase;
};

/** A part that the waiting sheet kept no room for. It unfolds, so the sheet grows instead of jumping. */
function Unfolding({ children }: { children: ReactNode }) {
  return (
    <div className="unfold w-full">
      <div>{children}</div>
    </div>
  );
}

function SheetFact({ children, label, valueClassName = "text-foreground" }: { children: string; label: string; valueClassName?: string }) {
  return (
    <div className="rounded-[20px] bg-primary/5 p-2.5 sm:rounded-lg">
      <p className="text-[10px] text-muted sm:text-[11px]">{label}</p>
      <p className={`mt-0.5 truncate font-extrabold ${valueClassName}`}>{children}</p>
    </div>
  );
}

/** What the product costs and the button that buys it. */
export function QuickViewFooter({ product, purchase }: { product: AwaitedProduct; purchase: ProductPurchase }) {
  const { closeOverlay } = useOverlay();
  const { cart, isAvailable, price, stock, variants } = purchase;

  return (
    <div className="flex flex-col items-stretch">
      <div className="flex w-full flex-wrap items-center justify-between gap-2 rounded-[20px] bg-primary/5 px-3.5 py-2.5 sm:rounded-lg sm:px-4 sm:py-3">
        <Link
          className="text-[11px] font-bold text-primary transition-colors hover:text-foreground sm:text-xs"
          data-press="text"
          href={`/shop/${product.slug}`}
          onClick={() => closeOverlay({ isNavigating: true })}
        >
          مشاهده صفحه کامل محصول و نظرات خریداران
        </Link>

        <div className="flex flex-wrap items-baseline gap-2">
          {price.baseAmount === null ? null : (
            <del className="text-xs font-normal text-muted line-through">{formatNumber(price.baseAmount)}</del>
          )}
          <p className="text-base font-black text-foreground sm:text-lg">
            <Price amount={price.amount} />
          </p>
        </div>
      </div>

      {variants.offered.length > 1 ? (
        <Unfolding>
          <div className="flex w-full flex-wrap items-center justify-center gap-1.5 pt-2.5">
            <span className="me-1 text-[11px] font-extrabold text-foreground">حجم / وزن:</span>
            {variants.offered.map((variant) => (
              <button
                key={String(variant.id)}
                aria-pressed={variant.isSelected}
                className={`min-h-9 cursor-pointer rounded-lg px-3 py-1.5 text-[11px] font-bold transition-colors ${
                  variant.isSelected
                    ? "bg-primary text-primary-foreground"
                    : variant.isAvailable
                      ? "bg-primary/5 text-foreground hover:bg-primary/10"
                      : "cursor-not-allowed bg-primary/5 text-muted opacity-60"
                }`}
                disabled={!variant.isAvailable}
                onClick={() => variants.select(variant.id)}
                type="button"
              >
                {variant.title}
              </button>
            ))}
          </div>
        </Unfolding>
      ) : null}

      <div className="mt-2.5 flex w-full items-center gap-2">
        {!isAvailable ? (
          <StockBell key={String(variants.selected.id)} className="min-w-0 flex-1" radius={12} size="md" variantId={variants.selected.id} />
        ) : cart.quantity > 0 ? (
          <QuantityCounter
            ariaLabel={`تعداد ${product.title}`}
            className="min-w-0 flex-1"
            maxValue={stock}
            onChange={(next) => void cart.change(next)}
            size="md"
            value={cart.quantity}
          />
        ) : (
          <Button
            className="h-11! min-h-11! min-w-0 flex-1 rounded-lg bg-primary px-5 text-xs font-bold text-primary-foreground hover:bg-primary/90 sm:text-sm"
            onPress={() => void cart.add()}
            size="md"
            variant="primary"
          >
            <Shop size={16} />
            افزودن به سبد خرید
          </Button>
        )}

        <ProductHeart
          className="size-11 aspect-square shrink-0"
          corner={12}
          mobileSize={18}
          pillColor="color-mix(in srgb, var(--primary) 5%, transparent)"
          productId={product.id}
          size={18}
        />
      </div>
    </div>
  );
}

/** The product in its sheet: the photos, four facts and a short text. */
export function QuickViewBody({ product, purchase }: QuickViewPartProps) {
  const [photo, setPhoto] = useState(0);
  const description = plainText(product.description);
  const image = product.gallery[photo] ?? product.image;
  const isAvailable = purchase?.isAvailable ?? false;

  return (
    <div className="flex flex-col items-center text-center">
      <div className="flex w-full flex-col items-center gap-3">
        <div className="flex w-full flex-col items-center">
          <div className="relative h-52 w-full overflow-hidden rounded-[20px] bg-primary/5 sm:h-60 sm:rounded-lg">
            <CdnImage
              alt={product.title}
              className="object-contain p-3 sm:p-4"
              fallbackType="product"
              fill
              media={image}
              showSkeleton={false}
              sizes="(max-width: 640px) 100vw, 560px"
              variant="large"
            />
            <CardBadge discountPercent={purchase?.price.discountPercent ?? null} isAvailable={isAvailable} />
          </div>

          {product.gallery.length > 1 ? (
            <Unfolding>
              <div className="flex justify-center gap-1.5 pt-2">
                {product.gallery.slice(0, 3).map((item, index) => (
                  <button
                    key={String(item.id)}
                    aria-label={`تصویر ${formatNumber(index + 1)}`}
                    aria-pressed={index === photo}
                    className={`relative size-8 cursor-pointer overflow-hidden rounded-lg p-0.5 ${index === photo ? "bg-primary" : "bg-primary/5"}`}
                    onClick={() => setPhoto(index)}
                    type="button"
                  >
                    <div className="relative h-full w-full overflow-hidden rounded-[10px] bg-primary/5">
                      <CdnImage alt="" className="object-contain" fill media={item} showSkeleton={false} sizes="32px" variant="thumbnail" />
                    </div>
                  </button>
                ))}
              </div>
            </Unfolding>
          ) : null}
        </div>

        <div className="grid w-full grid-cols-2 gap-2 text-center text-[11px] sm:gap-2.5 sm:text-xs">
          {product.categories.length > 0 ? (
            <SheetFact label="دسته‌بندی">{product.categories.map(({ title }) => title).join(" ، ")}</SheetFact>
          ) : null}
          {product.brand ? <SheetFact label="برند" valueClassName="text-primary">{product.brand.title}</SheetFact> : null}
          {purchase ? <SheetFact label="حجم / وزن">{purchase.variants.selected.title}</SheetFact> : null}
          <SheetFact label="موجودی">{purchase && isAvailable ? `${formatNumber(purchase.stock)} عدد` : "ناموجود"}</SheetFact>
        </div>
      </div>

      {description ? (
        <Unfolding>
          <div className="mt-3 w-full space-y-1 rounded-[20px] bg-primary/5 p-3 text-center sm:rounded-lg">
            <p className="line-clamp-2 text-[11px] leading-relaxed text-muted sm:line-clamp-3 sm:text-xs">{description}</p>
          </div>
        </Unfolding>
      ) : null}
    </div>
  );
}
