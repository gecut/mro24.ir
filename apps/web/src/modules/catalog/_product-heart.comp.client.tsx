"use client";

import { useWishlistHeart } from "@/shared/lib/client";
import { PulseHeart, showToast } from "@/shared/ui";

import type { SoldProduct } from "./awaited.types";

type ProductHeartProps = {
  className: string;
  corner: number;
  mobileSize: number;
  pillColor: string;
  productId: SoldProduct["id"];
  size: number;
};

export function ProductHeart({ productId, ...look }: ProductHeartProps) {
  const { isWished, press } = useWishlistHeart(productId, { tell: showToast });

  return (
    <PulseHeart
      {...look}
      label={isWished ? "حذف از علاقه‌مندی‌ها" : "افزودن به علاقه‌مندی"}
      liked={isWished}
      onPress={() => void press()}
    />
  );
}
