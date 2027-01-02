"use client";

import { Button, Card } from "@heroui/react";
import Link from "next/link";

import { formatNumber } from "@/shared/lib";
import { BellToggle, CdnImage, isPlainClick, Price, QuantityCounter, showToast, useOpenOverlay } from "@/shared/ui";

import type { ListedProduct } from "./awaited.types";

import { CardBadge } from "./_card-badge.comp";
import { ProductHeart } from "./_product-heart.comp.client";
import { quickViewOverlay } from "./_quick-view-overlay.util";
import { bellLabels, StockBell } from "./_stock-bell.comp.client";
import { useCardPrice } from "./card-price.feature.client";
import { preloadQuickView } from "./deferred-quick-view.comp.client";
import { useVariantBuying } from "./variant-buying.feature.client";

export type ProductCardProps = {
  /** Fetch the photo with high priority: only for cards in the first viewport. */
  imagePreload?: boolean;
  product: Omit<ListedProduct, "brand" | "createdAt" | "hasTierPricing" | "hoverImage">;
  showWishlistToggle?: boolean;
  surfaceClassName?: string;
};

/** A product in a grid or a shelf. The photo and the name open the product sheet; the button buys without leaving the list. */
export function ProductCard({
  imagePreload = false,
  product,
  showWishlistToggle = false,
  surfaceClassName = "bg-default/60",
}: ProductCardProps) {
  const openOverlay = useOpenOverlay();
  const price = useCardPrice(product);
  const { add, change, quantity } = useVariantBuying({ product, unitPrice: price?.amount ?? 0, variant: product.soleVariant }, { tell: showToast });
  const openSheet = () => openOverlay(quickViewOverlay({ slug: product.slug, title: product.title }));

  return (
    <Card className={`@container h-full gap-2.5 rounded-xl p-2 @[200px]:rounded-2xl @[200px]:p-2.5 lg:gap-2 ${surfaceClassName}`}>
      <div className="space-y-2 relative">
        <div className="aspect-square w-full overflow-hidden rounded-[10px] bg-primary/5 @[200px]:rounded-[14px] sm:aspect-[4/3]">
          <button
            aria-label={`مشاهده جزئیات ${product.title}`}
            className="relative block h-full w-full cursor-pointer p-0 focus-visible:outline-none"
            onClick={openSheet}
            onPointerDown={preloadQuickView}
            type="button"
          >
            <CdnImage
              alt={product.image?.alt ?? product.title}
              className="object-contain p-2.5 @[200px]:p-3"
              fallbackType="product"
              fill
              media={product.image}
              preload={imagePreload}
              showSkeleton={false}
              sizes="(max-width: 640px) 45vw, (max-width: 1024px) 30vw, 20vw"
            />
          </button>
          <CardBadge discountPercent={price?.discountPercent ?? null} isAvailable={product.inStock} />
        </div>

        <div className="space-y-1">
          <Card.Header className="gap-1 p-0">
            <Card.Title className="line-clamp-2 min-h-[2.4rem] text-xs font-extrabold leading-relaxed text-foreground @[200px]:min-h-9 @[200px]:text-[13px] @[200px]:leading-snug">
              {/* A link, so that a new tab and a search engine find the page of the product. */}
              <Link
                className="w-full cursor-pointer text-right transition-colors hover:text-accent focus-visible:outline-none"
                data-press="text"
                href={`/shop/${product.slug}`}
                onClick={(event) => {
                  if (!isPlainClick(event)) return;
                  event.preventDefault();
                  openSheet();
                }}
                onPointerDown={preloadQuickView}
                prefetch={false}
              >
                {product.title}
              </Link>
            </Card.Title>
          </Card.Header>

          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            {price?.baseAmount ? (
              <del className="text-[10px] font-bold text-muted line-through">
                {formatNumber(price.baseAmount)}
              </del>
            ) : null}
            {price ? <Price amount={price.amount} className="font-bold text-foreground" /> : null}
          </div>
        </div>
      </div>

      <Card.Footer className="mt-auto flex items-center gap-1.5 p-0 sm:gap-2">
        {!product.inStock ? (
          product.soleVariant ? (
            <StockBell className="min-w-0 flex-1" radius={14} size="sm" variantId={product.soleVariant.id} />
          ) : (
            // Of several models the visitor chooses one in the sheet.
            <BellToggle {...bellLabels} className="min-w-0 flex-1" onPress={openSheet} onPressStart={preloadQuickView} pressed={false} radius={14} size="sm" />
          )
        ) : quantity > 0 ? (
          <QuantityCounter
            ariaLabel={`تعداد ${product.title}`}
            className="min-w-0 flex-1 rounded-[10px] @[200px]:rounded-[14px]"
            onChange={(next) => void change(next)}
            value={quantity}
          />
        ) : (
          <Button
            className="h-11! min-h-11! min-w-0 flex-1 whitespace-nowrap rounded-[10px]! bg-primary px-2 text-[10px] font-bold text-primary-foreground hover:bg-primary/90 @[200px]:rounded-[14px]! @[200px]:text-xs sm:h-9! sm:min-h-9! sm:px-3"
            fullWidth
            onPress={product.soleVariant ? () => void add() : openSheet}
            onPressStart={product.soleVariant ? undefined : preloadQuickView}
            variant="primary"
          >
            افزودن به سبد خرید
          </Button>
        )}

        {showWishlistToggle ? (
          <ProductHeart
            className="size-11 aspect-square shrink-0 sm:size-9"
            corner={14}
            mobileSize={17}
            pillColor="var(--background)"
            productId={product.id}
            size={16}
          />
        ) : null}
      </Card.Footer>
    </Card>
  );
}
