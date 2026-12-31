"use client";

import { Button } from "@heroui/react";
import { cn } from "@heroui/styles";
import { Star } from "@solar-icons/react-perf/category/like/Linear";

import { StatusRegion } from "@/shared/ui";

import { ReviewFormPart } from "./_form-dialog-part.comp.client";
import { useProductReviews } from "./product-reviews.feature.client";

export type WriteReviewProps = { className?: string; productId: number | string; productTitle: string };

/** The review of one product from another page, such as a delivered order: the button and the same form as on the product. */
export function WriteReview({ className, productId, productTitle }: WriteReviewProps) {
  const { form, notice } = useProductReviews({ initial: null, productId });

  return (
    <div className={cn("grid justify-items-start gap-3", className)}>
      <Button aria-label={`ثبت نظر برای ${productTitle}`} onPress={() => void form.open()} size="sm" variant="secondary">
        <Star aria-hidden="true" className="size-4" />
        ثبت نظر
      </Button>
      <StatusRegion className="empty:hidden" message={notice} />
      <ReviewFormPart form={form} />
    </div>
  );
}
