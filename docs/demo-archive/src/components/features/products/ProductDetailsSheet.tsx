"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Button } from "@heroui/react";
import { ShopIcon } from "@solar-icons/react/linear";
import BellToggle from "@/components/ui/BellToggle";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Price } from "@/components/ui/Price";
import PulseHeart from "@/components/ui/PulseHeart";
import { QuantityCounter } from "@/components/ui/QuantityCounter";
import { useStore } from "@/hooks/useStore";
import { formatNumber } from "@/lib/format";
import {
  getMaxOrderQuantity,
  getPrimaryMedia,
  getSellableStock,
  getVariantById,
  hasVariantDiscount,
  isVariantAvailable,
} from "@/lib/product";
import type { Product } from "@/types/product";

function ProductDetailsSheetBody({
  product,
  onClose,
}: {
  product: Product;
  onClose: () => void;
}) {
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
  const showDiscount = hasVariantDiscount(selectedVariant) && isAvailable;
  const isWishlisted = wishlistIds.includes(product.id);
  const isStockAlertActive = stockAlertIds.includes(product.id);
  const cartItem = cartItems.find(
    (item) =>
      item.product.id === product.id && item.variantId === selectedVariant.id,
  );

  const wishlistAction = (
    <PulseHeart
      square
      liked={isWishlisted}
      onChange={() => toggleWishlist(product.id)}
      showCount={false}
      size={18}
      mobileSize={18}
      corner={12}
      pillColor="color-mix(in srgb, var(--primary) 5%, transparent)"
      idleColor="var(--muted)"
      likedColor="#ef4444"
      className="size-11 aspect-square shrink-0"
      label={isWishlisted ? "حذف از علاقه‌مندی‌ها" : "افزودن به علاقه‌مندی"}
    />
  );

  const footer = (
    <div className="flex flex-col items-stretch gap-2.5">
      <div className="flex w-full flex-wrap items-center justify-between gap-2 rounded-[20px] bg-primary/5 px-3.5 py-2.5 sm:rounded-lg sm:px-4 sm:py-3">
        <Link
          href={`/products/${product.slug}`}
          onClick={onClose}
          className="text-[11px] font-bold text-primary transition-colors hover:text-foreground sm:text-xs"
        >
          مشاهده صفحه کامل محصول و نظرات خریداران
        </Link>

        <div className="flex flex-wrap items-baseline gap-2">
          {selectedVariant.pricing.basePrice >
          selectedVariant.pricing.salePrice ? (
            <span className="text-xs font-normal text-muted line-through">
              {formatNumber(selectedVariant.pricing.basePrice)}
            </span>
          ) : null}
          <p className="text-base font-black text-foreground sm:text-lg">
            <Price amount={selectedVariant.pricing.salePrice} />
          </p>
        </div>
      </div>

      {product.variants.length > 1 ? (
        <div className="flex w-full flex-wrap items-center justify-center gap-1.5">
          <span className="ml-1 text-[11px] font-extrabold text-foreground">
            حجم / وزن:
          </span>
          {product.variants.map((variant) => {
            const isSelected = variant.id === selectedVariant.id;
            const available = isVariantAvailable(variant);
            return (
              <button
                key={variant.id}
                type="button"
                disabled={!available}
                onClick={() => setSelectedVariantId(variant.id)}
                className={`min-h-9 cursor-pointer rounded-lg px-3 py-1.5 text-[11px] font-bold transition-colors ${
                  isSelected
                    ? "bg-primary text-primary-foreground"
                    : available
                      ? "bg-primary/5 text-foreground hover:bg-primary/10"
                      : "cursor-not-allowed bg-primary/5 text-muted opacity-60"
                }`}
              >
                {variant.label}
              </button>
            );
          })}
        </div>
      ) : null}

      <div className="flex w-full items-center gap-2">
        {!isAvailable ? (
          <BellToggle
            fullWidth
            pressed={isStockAlertActive}
            onChange={() => toggleStockAlert(product.id)}
            offLabel="موجود شد خبر بده!"
            onLabel="خبرت می‌کنیم!"
            size="md"
            radius={12}
            badge={false}
            background="var(--surface-secondary)"
            color="var(--foreground)"
            onBackground="var(--primary)"
            onColor="var(--primary-foreground)"
            className="min-w-0 flex-1"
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
            className="min-w-0 flex-1"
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
            className="h-11! min-h-11! min-w-0 flex-1 rounded-lg bg-primary px-5 text-xs font-bold text-primary-foreground hover:bg-primary/90 sm:text-sm"
          >
            <ShopIcon size={16} />
            افزودن به سبد خرید
          </Button>
        )}

        {wishlistAction}
      </div>
    </div>
  );

  return (
    <BottomSheet
      isOpen
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title={product.title}
      footer={footer}
      footerClassName="flex-col items-stretch bg-background px-5 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:px-6 sm:pb-[max(1.5rem,env(safe-area-inset-bottom))] md:px-6 md:pt-3 md:pb-6"
      size="md"
      closeAriaLabel="بستن مشخصات محصول"
    >
      <div className="flex flex-col items-center gap-3 text-center">
        {/* چیدمان ستونی وسط‌چین در موبایل و دسکتاپ */}
        <div className="flex w-full flex-col items-center gap-3">
          <div className="flex w-full flex-col items-center space-y-2">
            <div className="relative h-52 w-full overflow-hidden rounded-[20px] bg-primary/5 sm:h-60 sm:rounded-lg">
              <Image
                src={selectedImage}
                alt={product.title}
                fill
                sizes="(max-width: 640px) 100vw, 560px"
                className="object-contain p-3 sm:p-4"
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
              <div className="flex justify-center gap-1.5">
                {product.media.slice(0, 3).map((mediaItem, idx) => (
                  <button
                    key={mediaItem.id}
                    type="button"
                    onClick={() => setSelectedImage(mediaItem.url)}
                    aria-label={`تصویر ${idx + 1}`}
                    className={`relative size-8 overflow-hidden rounded-lg p-0.5 ${
                      selectedImage === mediaItem.url
                        ? "bg-primary"
                        : "bg-primary/5"
                    }`}
                  >
                    <div className="relative h-full w-full overflow-hidden rounded-[10px] bg-primary/5">
                      <Image
                        src={mediaItem.url}
                        alt={mediaItem.alt}
                        fill
                        sizes="32px"
                        className="object-contain"
                      />
                    </div>
                  </button>
                ))}
              </div>
            ) : null}
          </div>

          <div className="grid w-full grid-cols-2 gap-2 text-center text-[11px] sm:gap-2.5 sm:text-xs">
            <div className="rounded-[20px] bg-primary/5 p-2.5 sm:rounded-lg">
              <p className="text-[10px] text-muted sm:text-[11px]">دسته‌بندی</p>
              <p className="mt-0.5 truncate font-extrabold text-foreground">
                {product.categories.map((c) => c.name).join(" ، ")}
              </p>
            </div>
            <div className="rounded-[20px] bg-primary/5 p-2.5 sm:rounded-lg">
              <p className="text-[10px] text-muted sm:text-[11px]">برند</p>
              <p className="mt-0.5 truncate font-extrabold text-primary">
                {product.brand.name}
              </p>
            </div>
            <div className="rounded-[20px] bg-primary/5 p-2.5 sm:rounded-lg">
              <p className="text-[10px] text-muted sm:text-[11px]">حجم / وزن</p>
              <p className="mt-0.5 truncate font-extrabold text-foreground">
                {selectedVariant.label}
              </p>
            </div>
            <div className="rounded-[20px] bg-primary/5 p-2.5 sm:rounded-lg">
              <p className="text-[10px] text-muted sm:text-[11px]">موجودی</p>
              <p className="mt-0.5 truncate font-extrabold text-foreground">
                {isAvailable
                  ? `${formatNumber(sellableStock)} ${
                      selectedVariant.sellingUnit.type === "weight"
                        ? "کیلوگرم"
                        : "عدد"
                    }`
                  : "ناموجود"}
              </p>
            </div>
          </div>
        </div>

        {product.shortDescription || product.description ? (
          <div className="w-full space-y-1 rounded-[20px] bg-primary/5 p-3 text-center sm:rounded-lg">
            {product.shortDescription ? (
              <p className="line-clamp-1 text-xs font-bold text-primary">
                {product.shortDescription}
              </p>
            ) : null}
            {product.description ? (
              <p className="line-clamp-2 text-[11px] leading-relaxed text-muted sm:line-clamp-3 sm:text-xs">
                {product.description}
              </p>
            ) : null}
          </div>
        ) : null}
      </div>
    </BottomSheet>
  );
}

export function ProductDetailsSheet() {
  const { activeProductSheet, closeProductSheet } = useStore();

  if (!activeProductSheet) {
    return null;
  }

  return (
    <ProductDetailsSheetBody
      key={activeProductSheet.id}
      product={activeProductSheet}
      onClose={closeProductSheet}
    />
  );
}
