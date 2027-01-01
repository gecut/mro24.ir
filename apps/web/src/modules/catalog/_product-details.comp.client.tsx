"use client";

import type { ReactNode } from "react";

import { Button, Chip } from "@heroui/react";
import { Shop } from "@solar-icons/react-perf/category/shopping/Linear";
import { useState } from "react";

import { formatNumber } from "@/shared/lib";
import { CdnImage, Price, QuantityCounter, showToast } from "@/shared/ui";

import type { SoldProduct } from "./awaited.types";
import type { ProductPurchase } from "./product-purchase.feature.client";

import { CardBadge } from "./_card-badge.comp";
import { ProductHeart } from "./_product-heart.comp.client";
import { StockBell } from "./_stock-bell.comp.client";
import { useProductPurchase } from "./product-purchase.feature.client";

type ProductDetailsProps = {
  /** The text about the product, drawn on the server. */
  description: ReactNode;
  product: SoldProduct;
};

function ProductGallery({ badge, product }: { badge: ReactNode; product: SoldProduct }) {
  const [photo, setPhoto] = useState(0);

  return (
    <div className="space-y-3 md:col-span-5">
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[20px] bg-default/30">
        <CdnImage
          alt={product.title}
          className="object-contain p-4"
          fallbackType="product"
          fill
          media={product.gallery[photo] ?? product.image}
          preload
          showSkeleton={false}
          sizes="(max-width: 768px) 100vw, 40vw"
          variant="large"
        />
        {badge}
      </div>

      {product.gallery.length > 1 ? (
        <div className="flex gap-2">
          {product.gallery.map((item, index) => (
            <button
              key={String(item.id)}
              aria-label={`تصویر ${formatNumber(index + 1)}`}
              aria-pressed={index === photo}
              className={`relative h-16 w-20 cursor-pointer overflow-hidden rounded-lg p-1 ${index === photo ? "bg-primary" : "bg-background"}`}
              onClick={() => setPhoto(index)}
              type="button"
            >
              <div className="relative h-full w-full overflow-hidden rounded-[8px] bg-default/30">
                <CdnImage alt="" className="object-contain p-1" fill media={item} showSkeleton={false} sizes="80px" variant="thumbnail" />
              </div>
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function PurchaseRow({ product, purchase: { cart, isAvailable, price, stock, variants } }: { product: SoldProduct; purchase: ProductPurchase }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 rounded-[20px] bg-background p-3">
      <div className="flex flex-wrap items-baseline gap-3">
        {price.baseAmount === null ? null : (
          <del className="text-xs font-normal text-field-placeholder line-through">{formatNumber(price.baseAmount)}</del>
        )}
        <p className="text-base font-semibold text-foreground sm:text-lg">
          <Price amount={price.amount} />
        </p>
      </div>

      <div className="flex w-full items-center gap-2 sm:w-auto sm:gap-3">
        {!isAvailable ? (
          <StockBell
            key={String(variants.selected.id)}
            className="min-w-0 flex-1 sm:w-52 sm:flex-initial"
            radius={8}
            size="lg"
            variantId={variants.selected.id}
          />
        ) : cart.quantity > 0 ? (
          <QuantityCounter
            ariaLabel={`تعداد ${product.title}`}
            className="min-w-0 flex-1 rounded-[8px] sm:w-44 sm:flex-initial"
            maxValue={stock}
            onChange={(next) => void cart.change(next)}
            size="md"
            value={cart.quantity}
          />
        ) : (
          <Button
            className="h-11! min-h-11! min-w-0 flex-1 gap-1.5 rounded-[8px]! bg-primary px-4 text-xs font-bold text-primary-foreground hover:bg-primary/90 sm:flex-initial sm:gap-2 sm:px-7 sm:text-sm"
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
          corner={8}
          mobileSize={18}
          pillColor="var(--surface)"
          productId={product.id}
          size={18}
        />
      </div>
    </div>
  );
}

/** The product on its own page: photos, facts, models and the purchase. */
export function ProductDetails({ description, product }: ProductDetailsProps) {
  const purchase = useProductPurchase(product, { tell: showToast });
  const isAvailable = purchase?.isAvailable ?? false;
  const stockText = purchase && isAvailable ? `${formatNumber(purchase.stock)} عدد` : "ناموجود";
  const [category] = product.categories;

  return (
    <div data-page-frame="" className="grid grid-cols-1 gap-8 rounded-3xl bg-default/60 p-4 md:grid-cols-12">
      <ProductGallery
        badge={<CardBadge discountPercent={purchase?.price.discountPercent ?? null} isAvailable={isAvailable} />}
        product={product}
      />

      <div className="flex min-w-0 flex-col justify-between gap-6 md:col-span-7">
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            {category ? (
              <Chip className="rounded-lg bg-default/30 px-3 py-1 text-xs font-bold text-foreground" color="default" size="sm">
                {category.title}
              </Chip>
            ) : null}
            {product.brand ? (
              <Chip className="rounded-lg bg-background px-3 py-1 text-xs font-bold text-foreground" color="default" size="sm">
                برند: {product.brand.title}
              </Chip>
            ) : null}
            <Chip className="rounded-lg px-3 py-1 text-xs font-bold" color={isAvailable ? "accent" : "danger"} size="sm" variant="primary">
              {isAvailable ? `موجود (${stockText})` : stockText}
            </Chip>
          </div>

          <h1 className="text-xl font-black text-foreground sm:text-3xl">{product.title}</h1>

          {description ? (
            <div className="space-y-1.5 rounded-[20px] bg-background p-4">
              <p className="text-xs font-extrabold text-foreground">توضیحات محصول</p>
              <div className="rich-text text-sm leading-relaxed text-muted [&_:first-child]:mt-0 [&_:last-child]:mb-0">{description}</div>
            </div>
          ) : null}

          {purchase && purchase.variants.offered.length > 1 ? (
            <div className="space-y-2">
              <p className="text-xs font-extrabold text-foreground">انتخاب وزن / مقدار</p>
              <div className="flex flex-wrap gap-2">
                {purchase.variants.offered.map((variant) => (
                  <button
                    key={String(variant.id)}
                    aria-pressed={variant.isSelected}
                    className={`min-h-11 cursor-pointer rounded-lg px-4 py-2 text-xs font-bold transition-colors sm:min-h-10 ${
                      variant.isSelected
                        ? "bg-primary text-primary-foreground"
                        : variant.isAvailable
                          ? "bg-background text-foreground hover:bg-default/30"
                          : "cursor-not-allowed bg-default/30 text-muted opacity-60"
                    }`}
                    disabled={!variant.isAvailable}
                    onClick={() => purchase.variants.select(variant.id)}
                    type="button"
                  >
                    {variant.title}
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          <div className="grid grid-cols-2 gap-2.5 rounded-[20px] bg-background p-3 text-xs sm:grid-cols-3">
            {product.brand ? (
              <div className="rounded-[8px] bg-default/30 p-3">
                <p className="text-[11px] text-muted">برند</p>
                <p className="mt-1 font-extrabold text-primary">{product.brand.title}</p>
              </div>
            ) : null}
            {purchase ? (
              <div className="rounded-[8px] bg-default/30 p-3">
                <p className="text-[11px] text-muted">حجم / وزن</p>
                <p className="mt-1 font-extrabold text-foreground">{purchase.variants.selected.title}</p>
              </div>
            ) : null}
            <div className="col-span-2 rounded-[8px] bg-default/30 p-3 sm:col-span-1">
              <p className="text-[11px] text-muted">موجودی</p>
              <p className="mt-1 font-extrabold text-foreground">{stockText}</p>
            </div>
          </div>
        </div>

        {purchase ? <PurchaseRow product={product} purchase={purchase} /> : null}
      </div>
    </div>
  );
}
