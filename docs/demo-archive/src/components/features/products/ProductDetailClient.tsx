"use client";

import { useState } from "react";
import Image from "next/image";
import { Button, Chip } from "@heroui/react";
import { ShopIcon } from "@solar-icons/react/linear";
import BellToggle from "@/components/ui/BellToggle";
import { Price } from "@/components/ui/Price";
import PulseHeart from "@/components/ui/PulseHeart";
import { QuantityCounter } from "@/components/ui/QuantityCounter";
import { useStore } from "@/hooks/useStore";
import { formatNumber } from "@/lib/format";
import {
  getMaxOrderQuantity,
  getPrimaryCategory,
  getPrimaryMedia,
  getSellableStock,
  getVariantById,
  hasVariantDiscount,
  isVariantAvailable,
} from "@/lib/product";
import type { Product } from "@/types/product";

interface ProductDetailClientProps {
  product: Product;
}

export function ProductDetailClient({ product }: ProductDetailClientProps) {
  const {
    cartItems,
    addToCart,
    setCartQuantity,
    wishlistIds,
    toggleWishlist,
    stockAlertIds,
    toggleStockAlert,
  } = useStore();
  const primaryMedia = getPrimaryMedia(product);
  const [selectedVariantId, setSelectedVariantId] = useState(
    product.defaultVariantId,
  );
  const [selectedImage, setSelectedImage] = useState(primaryMedia.url);

  const selectedVariant = getVariantById(product, selectedVariantId);
  const isAvailable = isVariantAvailable(selectedVariant);
  const sellableStock = getSellableStock(selectedVariant);
  const maxOrderQty = getMaxOrderQuantity(selectedVariant);
  const primaryCategory = getPrimaryCategory(product);
  const isWishlisted = wishlistIds.includes(product.id);
  const isStockAlertActive = stockAlertIds.includes(product.id);
  const showDiscount = hasVariantDiscount(selectedVariant) && isAvailable;
  const cartItem = cartItems.find(
    (item) =>
      item.product.id === product.id && item.variantId === selectedVariant.id,
  );

  const handleSelectVariant = (variantId: string) => {
    const nextVariant = getVariantById(product, variantId);
    setSelectedVariantId(nextVariant.id);
  };

  return (
    <div className="grid grid-cols-1 gap-8 rounded-3xl bg-default/60 p-4 md:grid-cols-12">
      <div className="space-y-3 md:col-span-5">
        <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[20px] bg-default/30">
          <Image
            src={selectedImage}
            alt={product.title}
            fill
            sizes="(max-width: 768px) 100vw, 40vw"
            className="object-contain p-4"
            priority
          />
          {!isAvailable ? (
            <span className="pointer-events-none absolute left-0 top-0 z-10 flex min-h-6 flex-col items-center justify-center rounded-xl bg-red-600 px-2 pt-0.75 text-[9px] font-bold leading-none text-secondary-foreground sm:min-h-7 sm:px-2.5 sm:text-[10px]">
              ناموجود
            </span>
          ) : showDiscount && selectedVariant.pricing.discountPercent ? (
            <span className="pointer-events-none absolute left-0 top-0 z-10 flex min-h-6 min-w-7 flex-col items-center justify-center rounded-xl bg-red-600 px-1.5 pt-0.75 text-[9px] font-black leading-none text-primary-foreground sm:min-h-7 sm:min-w-8 sm:px-2 sm:text-[10px]">
              {formatNumber(selectedVariant.pricing.discountPercent)}٪
            </span>
          ) : null}
        </div>

        {product.media.length > 1 ? (
          <div className="flex gap-2">
            {product.media.map((mediaItem, idx) => (
              <button
                key={mediaItem.id}
                type="button"
                onClick={() => setSelectedImage(mediaItem.url)}
                aria-label={`تصویر ${idx + 1}`}
                className={`relative h-16 w-20 overflow-hidden rounded-lg p-1 ${
                  selectedImage === mediaItem.url
                    ? "bg-primary"
                    : "bg-background"
                }`}
              >
                <div className="relative h-full w-full overflow-hidden rounded-[8px] bg-default/30">
                  <Image
                    src={mediaItem.url}
                    alt={mediaItem.alt}
                    fill
                    sizes="80px"
                    className="object-contain p-1"
                  />
                </div>
              </button>
            ))}
          </div>
        ) : null}
      </div>

      <div className="flex flex-col justify-between gap-6 md:col-span-7">
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            {primaryCategory ? (
              <Chip
                size="sm"
                color="default"
                className="rounded-lg bg-default/30 px-3 py-1 text-xs font-bold text-foreground"
              >
                {primaryCategory.name}
              </Chip>
            ) : null}
            <Chip
              size="sm"
              color="default"
              className="rounded-lg bg-background px-3 py-1 text-xs font-bold text-foreground"
            >
              برند: {product.brand.name}
            </Chip>
            <Chip
              size="sm"
              color={isAvailable ? "accent" : "danger"}
              variant="primary"
              className="rounded-lg px-3 py-1 text-xs font-bold"
            >
              {isAvailable
                ? `موجود (${formatNumber(sellableStock)}${
                    selectedVariant.sellingUnit.type === "weight"
                      ? " کیلوگرم"
                      : " عدد"
                  })`
                : "ناموجود"}
            </Chip>
          </div>

          <h1 className="text-xl font-black text-foreground sm:text-3xl">
            {product.title}
          </h1>

          {product.shortDescription || product.description ? (
            <div className="space-y-1.5 rounded-[20px] bg-background p-4">
              <p className="text-xs font-extrabold text-foreground">
                توضیحات محصول
              </p>
              {product.shortDescription ? (
                <p className="text-xs font-bold text-primary">
                  {product.shortDescription}
                </p>
              ) : null}
              {product.description ? (
                <p className="text-sm leading-relaxed text-muted">
                  {product.description}
                </p>
              ) : null}
            </div>
          ) : null}

          {product.variants.length > 1 ? (
            <div className="space-y-2">
              <p className="text-xs font-extrabold text-foreground">
                انتخاب وزن / مقدار
              </p>
              <div className="flex flex-wrap gap-2">
                {product.variants.map((variant) => {
                  const isSelected = variant.id === selectedVariant.id;
                  const available = isVariantAvailable(variant);
                  return (
                    <button
                      key={variant.id}
                      type="button"
                      disabled={!available}
                      onClick={() => handleSelectVariant(variant.id)}
                      className={`min-h-11 rounded-lg px-4 py-2 text-xs font-bold transition-colors sm:min-h-10 ${
                        isSelected
                          ? "bg-primary text-primary-foreground"
                          : available
                            ? "bg-background text-foreground hover:bg-default/30"
                            : "cursor-not-allowed bg-default/30 text-muted opacity-60"
                      }`}
                    >
                      {variant.label}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}

          <div className="grid grid-cols-2 gap-2.5 rounded-[20px] bg-background p-3 text-xs sm:grid-cols-3">
            <div className="rounded-[8px] bg-default/30 p-3">
              <p className="text-[11px] text-muted">برند</p>
              <p className="mt-1 font-extrabold text-primary">
                {product.brand.name}
              </p>
            </div>
            <div className="rounded-[8px] bg-default/30 p-3">
              <p className="text-[11px] text-muted">حجم / وزن</p>
              <p className="mt-1 font-extrabold text-foreground">
                {selectedVariant.label}
              </p>
            </div>
            <div className="col-span-2 rounded-[8px] bg-default/30 p-3 sm:col-span-1">
              <p className="text-[11px] text-muted">موجودی</p>
              <p className="mt-1 font-extrabold text-foreground">
                {isAvailable
                  ? `${formatNumber(sellableStock)}${
                      selectedVariant.sellingUnit.type === "weight"
                        ? " کیلوگرم"
                        : " عدد"
                    }`
                  : "ناموجود"}
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 rounded-[20px] bg-background p-3">
          <div className="flex flex-wrap items-baseline gap-3">
            {selectedVariant.pricing.basePrice >
            selectedVariant.pricing.salePrice ? (
              <span className="text-xs font-normal text-field-placeholder line-through">
                {formatNumber(selectedVariant.pricing.basePrice)}
              </span>
            ) : null}
            <p className="text-base font-semibold text-foreground sm:text-lg">
              <Price amount={selectedVariant.pricing.salePrice} />
            </p>
          </div>

          <div className="flex w-full items-center gap-2 sm:w-auto sm:gap-3">
            {!isAvailable ? (
              <BellToggle
                fullWidth
                pressed={isStockAlertActive}
                onChange={() => toggleStockAlert(product.id)}
                offLabel="موجود شد خبر بده!"
                onLabel="خبرت می‌کنیم!"
                size="lg"
                radius={8}
                badge={false}
                background="var(--surface-secondary)"
                color="var(--foreground)"
                onBackground="var(--primary)"
                onColor="var(--primary-foreground)"
                className="min-w-0 flex-1 sm:w-52 sm:flex-initial"
              />
            ) : cartItem ? (
              <QuantityCounter
                ariaLabel={`تعداد ${product.title}`}
                minValue={0}
                maxValue={maxOrderQty}
                step={selectedVariant.sellingUnit.step}
                value={cartItem.quantity}
                onChange={(val) =>
                  setCartQuantity(product.id, val, selectedVariant.id)
                }
                tone="secondary"
                size="md"
                className="min-w-0 flex-1 rounded-[8px] sm:w-44 sm:flex-initial"
              />
            ) : (
              <Button
                size="md"
                variant="primary"
                onPress={() =>
                  addToCart(
                    product,
                    selectedVariant.sellingUnit.minQty,
                    selectedVariant.id,
                  )
                }
                className="h-11! min-h-11! min-w-0 flex-1 gap-1.5 rounded-[8px]! bg-primary px-4 text-xs font-bold text-primary-foreground hover:bg-primary/90 sm:flex-initial sm:gap-2 sm:px-7 sm:text-sm"
              >
                <ShopIcon size={16} />
                افزودن به سبد خرید
              </Button>
            )}

            <PulseHeart
              square
              liked={isWishlisted}
              onChange={() => toggleWishlist(product.id)}
              showCount={false}
              size={18}
              mobileSize={18}
              corner={8}
              pillColor="var(--surface)"
              idleColor="var(--muted)"
              likedColor="#ef4444"
              className="size-11 aspect-square shrink-0"
              label={
                isWishlisted ? "حذف از علاقه‌مندی‌ها" : "افزودن به علاقه‌مندی"
              }
            />
          </div>
        </div>
      </div>
    </div>
  );
}
