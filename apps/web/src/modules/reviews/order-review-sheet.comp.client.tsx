"use client";

import { Button, Label, TextArea, TextField } from "@heroui/react";
import { ChatRoundDots } from "@solar-icons/react-perf/category/messages/Linear";

import { BottomSheet, showToast } from "@/shared/ui";

import { reviewLengths } from "./_bounds.constants";
import { RatingInput } from "./_rating-input.comp.client";
import { type OrderReviewOptions, useOrderReview } from "./order-review.feature.client";

export type OrderReviewSheetProps = Omit<OrderReviewOptions, "tell"> & { isOpen: boolean };

/** The review of an order, in a sheet over the orders. It sends the review, says how that went and closes. */
export function OrderReviewSheet({ isOpen, ...options }: OrderReviewSheetProps) {
  const { onOpenChange, order } = options;
  const { body, isPending, rating, setBody, setRating, submit } = useOrderReview({ ...options, tell: showToast });

  return (
    <BottomSheet
      closeAriaLabel="بستن فرم ثبت نظر"
      description="تجربه خود از کیفیت کالاها، بسته‌بندی و سرعت ارسال این سفارش را ثبت کنید."
      footer={(
        <div className="flex w-full items-center gap-2">
          <Button
            className="shrink-0 rounded-lg bg-foreground px-4 text-xs font-bold text-background hover:bg-foreground/90 sm:text-sm"
            onPress={() => onOpenChange(false)}
            size="md"
            variant="secondary"
          >
            انصراف
          </Button>
          <Button
            className="rounded-lg text-xs font-bold sm:text-sm"
            fullWidth
            isDisabled={isPending}
            onPress={() => void submit()}
            size="md"
            variant="primary"
          >
            {isPending ? "در حال ثبت..." : "ثبت نظر"}
          </Button>
        </div>
      )}
      fullHeight
      icon={<ChatRoundDots size={17} />}
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      size="sm"
      title={`ثبت نظر برای سفارش ${order.number}`}
    >
      <div className="space-y-4">
        <div className="flex flex-col items-center gap-2">
          <span className="text-xs font-bold text-foreground">امتیاز شما به این سفارش</span>
          <RatingInput buttonClassName="size-10" iconSize={26} label="امتیاز سفارش از ۱ تا ۵" onChange={setRating} rating={rating} />
        </div>

        <TextField className="w-full space-y-1.5" name="order-review-comment">
          <Label className="text-xs font-bold text-foreground">متن نظر شما</Label>
          <TextArea
            className="w-full rounded-lg bg-surface px-4 py-3 text-sm text-foreground placeholder:text-field-placeholder"
            maxLength={reviewLengths.body}
            onChange={(event) => setBody(event.target.value)}
            placeholder="تجربه خرید، تازگی محصولات و نحوه تحویل این سفارش را بنویسید"
            rows={4}
            value={body}
            variant="secondary"
          />
        </TextField>
      </div>
    </BottomSheet>
  );
}
