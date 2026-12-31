"use client";

import { Button } from "@heroui/react";
import { cn } from "@heroui/styles";
import { Heart } from "@solar-icons/react-perf/category/like/Linear";

import { useWishlistHeart } from "@/shared/lib/client";
import { StatusMessage } from "@/shared/ui";

import type { AwaitedProduct } from "./awaited.types";

export type WishButtonProps = {
  className?: string;
  /** With its words, where it stands alone. */
  hasLabel?: boolean;
  heart: ReturnType<typeof useWishlistHeart>;
};

/** The heart beside the add button. */
export function WishButton({ className, hasLabel = false, heart: { isPending, isWished, press } }: WishButtonProps) {
  const label = isWished ? "حذف از علاقه‌مندی‌ها" : "افزودن به علاقه‌مندی‌ها";

  return (
    <Button
      aria-label={hasLabel ? undefined : label}
      aria-pressed={isWished}
      className={cn(
        "min-h-control shrink-0 gap-2",
        hasLabel ? "flex-1 px-4" : "min-w-control px-0",
        isWished ? "tone-danger" : "bg-accent/5 text-muted pointer-fine:hover:text-danger",
        className,
      )}
      isPending={isPending}
      onPress={() => void press()}
      variant="secondary"
    >
      <Heart aria-hidden="true" className={cn("size-5", isWished && "fill-danger text-danger")} />
      {hasLabel ? <span className="type-body font-semibold">{label}</span> : null}
    </Button>
  );
}

/** Of a product: the state of its heart, and the message about a press that failed. */
export function useWish(productId: AwaitedProduct["id"]) {
  const heart = useWishlistHeart(productId);

  return {
    heart,
    message: heart.notice ? <StatusMessage tone={heart.notice.tone}>{heart.notice.text}</StatusMessage> : null,
  };
}
