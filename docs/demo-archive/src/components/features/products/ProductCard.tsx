"use client";

import Image from "next/image";
import { Button, Card } from "@heroui/react";
import BellToggle from "@/components/ui/BellToggle";
import { Price } from "@/components/ui/Price";
import PulseHeart from "@/components/ui/PulseHeart";
import { QuantityCounter } from "@/components/ui/QuantityCounter";
import { useStore } from "@/hooks/useStore";
import { formatNumber } from "@/lib/format";
import {
  getDefaultVariant,
  getMaxOrderQuantity,
  getPrimaryMedia,
  hasVariantDiscount,
  isVariantAvailable,
} from "@/lib/product";
import type { Product } from "@/types/product";

interface ProductCardProps {
  product: Product;
  surfaceClassName?: string;
  actionTone?: "primary" | "secondary";
  showWishlistToggle?: boolean;
}

export function ProductCard({
  product,
  surfaceClassName,
  showWishlistToggle = false,
}: ProductCardProps) {
  const {
    cartItems,
    addToCart,
    setCartQuantity,
    openProductSheet,
    wishlistIds,
    toggleWishlist,
    stockAlertIds,
    toggleStockAlert,
  } = useStore();
  const variant = getDefaultVariant(product);
  const primaryMedia = getPrimaryMedia(product);
  const isAvailable = isVariantAvailable(variant);
  const maxOrderQty = getMaxOrderQuantity(variant);
  const showDiscount = hasVariantDiscount(variant) && isAvailable;
  const isWishlisted = wishlistIds.includes(product.id);
  const isStockAlertActive = stockAlertIds.includes(product.id);
  const cartItem = cartItems.find(
    (item) => item.product.id === product.id && item.variantId === variant.id,
  );

  return (
    <Card
      className={`@container h-full gap-2.5 rounded-xl p-2 @[200px]:rounded-2xl @[200px]:p-2.5 lg:gap-2 ${surfaceClassName ?? "bg-default/60 "}`}
    >
      <div className="space-y-2 relative">
        <div className="aspect-square w-full overflow-hidden rounded-[10px] bg-primary/5 @[200px]:rounded-[14px] sm:aspect-[4/3]">
          <button
            type="button"
            onClick={() => openProductSheet(product)}
            aria-label={`مشاهده جزئیات ${product.title}`}
            className="relative block h-full w-full cursor-pointer p-0 focus-visible:outline-none"
          >
            <Image
              src={primaryMedia.url}
              alt={primaryMedia.alt}
              fill
              sizes="(max-width: 640px) 45vw, (max-width: 1024px) 30vw, 20vw"
              className="object-contain p-2.5 @[200px]:p-3"
            />
          </button>

          {!isAvailable ? (
            <span className="pointer-events-none absolute left-0 pt-0.75 top-0 z-10 flex flex-col min-h-6 items-center justify-center rounded-xl bg-red-600 px-2 text-[9px] font-bold leading-none text-secondary-foreground sm:min-h-7 sm:px-2.5 sm:text-[10px]">
              ناموجود
            </span>
          ) : showDiscount && variant.pricing.discountPercent ? (
            <span className="pointer-events-none absolute left-0 pt-0.75 top-0 z-10 flex flex-col min-h-6 min-w-7 items-center justify-center rounded-xl bg-red-600 px-1.5 text-[9px] font-black leading-none text-primary-foreground sm:min-h-7 sm:min-w-8 sm:px-2 sm:text-[10px]">
              {formatNumber(variant.pricing.discountPercent)}٪
            </span>
          ) : null}
        </div>

        <div className="space-y-1">
          <Card.Header className="gap-1 p-0">
            <Card.Title className="line-clamp-2 min-h-[2.4rem] text-xs font-extrabold leading-relaxed text-foreground @[200px]:min-h-9 @[200px]:text-[13px] @[200px]:leading-snug">
              <button
                type="button"
                onClick={() => openProductSheet(product)}
                className="w-full cursor-pointer text-right transition-colors hover:text-accent focus-visible:outline-none"
              >
                {product.title}
              </button>
            </Card.Title>
          </Card.Header>

          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            {variant.pricing.basePrice > variant.pricing.salePrice ? (
              <span className="text-[10px] font-bold text-muted line-through @[200px]:text-md">
                {formatNumber(variant.pricing.basePrice)}
              </span>
            ) : null}
            <Price
              amount={variant.pricing.salePrice}
              className="text-md font-bold text-foreground"
            />
          </div>
        </div>
      </div>

      <Card.Footer className="mt-auto flex items-center gap-1.5 p-0 sm:gap-2">
        {!isAvailable ? (
          <BellToggle
            fullWidth
            pressed={isStockAlertActive}
            onChange={() => toggleStockAlert(product.id)}
            offLabel="موجود شد خبر بده!"
            onLabel="خبرت می‌کنیم!"
            size="sm"
            radius={14}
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
            step={variant.sellingUnit.step}
            value={cartItem.quantity}
            onChange={(val) => setCartQuantity(product.id, val, variant.id)}
            tone="secondary"
            className="min-w-0 flex-1 rounded-[10px] @[200px]:rounded-[14px]"
          />
        ) : (
          <Button
            fullWidth
            variant="primary"
            onPress={() =>
              addToCart(product, variant.sellingUnit.minQty, variant.id)
            }
            className="h-11! min-h-11! min-w-0 flex-1 whitespace-nowrap rounded-[10px]! bg-primary px-2 text-[10px] font-bold text-primary-foreground hover:bg-primary/90 @[200px]:rounded-[14px]! @[200px]:text-xs sm:h-9! sm:min-h-9! sm:px-3"
          >
            افزودن به سبد خرید
          </Button>
        )}

        {showWishlistToggle ? (
          <PulseHeart
            square
            liked={isWishlisted}
            onChange={() => toggleWishlist(product.id)}
            showCount={false}
            size={16}
            mobileSize={17}
            corner={14}
            pillColor="var(--background)"
            idleColor="var(--muted)"
            likedColor="#ef4444"
            className="size-11 aspect-square shrink-0 sm:size-9"
            label={
              isWishlisted ? "حذف از علاقه‌مندی‌ها" : "افزودن به علاقه‌مندی"
            }
          />
        ) : null}
      </Card.Footer>
    </Card>
  );
}
