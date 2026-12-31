"use client";

import { Button, Input, Label, TextArea, TextField } from "@heroui/react";
import { ChatRoundDots } from "@solar-icons/react-perf/category/messages/Linear";

import { showToast } from "@/shared/ui";

import { reviewLengths } from "./_bounds.constants";
import { RatingInput } from "./_rating-input.comp.client";
import { useShopReview } from "./shop-review.feature.client";

const fieldClass = "w-full rounded-lg bg-background px-4 text-sm text-foreground placeholder:text-field-placeholder";

/** At the end of the home page: a visitor says what they think of the shop. */
export function ShopReviewForm() {
  const { change, draft, isPending, notice, submit } = useShopReview({ tell: showToast });

  return (
    <section aria-label="ثبت نظر مشتری" className="section-animate mx-auto max-w-7xl px-4 sm:px-6">
      <form
        className="space-y-4 rounded-3xl bg-default/60 p-6 lg:grid lg:grid-cols-12 lg:items-start lg:gap-8 lg:space-y-0"
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
      >
        <div className="flex flex-col items-center gap-3 text-center sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:text-right lg:col-span-4 lg:flex-col lg:items-start lg:gap-4">
          <div className="space-y-1">
            <h2 className="text-base font-black text-foreground sm:text-lg lg:text-xl">نظر خود را ثبت کنید</h2>
            <p className="text-xs leading-relaxed text-muted sm:text-sm">
              تجربه خرید خود را بنویسید تا در بخش نظرات مشتریان نمایش داده شود.
            </p>
          </div>

          <RatingInput
            buttonClassName="size-9"
            iconSize={22}
            label="امتیاز شما از ۱ تا ۵"
            onChange={(rating) => change({ rating })}
            rating={draft.rating}
          />
        </div>

        <div className="space-y-4 lg:col-span-8">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <TextField className="w-full space-y-1.5" name="review-author">
              <Label className="text-xs font-bold text-foreground">نام و نام خانوادگی</Label>
              <Input
                className={fieldClass}
                maxLength={reviewLengths.authorName}
                onChange={(event) => change({ authorName: event.target.value })}
                placeholder="مثلاً علی رضایی"
                value={draft.authorName}
                variant="secondary"
              />
            </TextField>

            <TextField className="w-full space-y-1.5" name="review-city">
              <Label className="text-xs font-bold text-foreground">شهر یا محله (اختیاری)</Label>
              <Input
                className={fieldClass}
                maxLength={reviewLengths.city}
                onChange={(event) => change({ city: event.target.value })}
                placeholder="مثلاً تهران، سعادت‌آباد"
                value={draft.city}
                variant="secondary"
              />
            </TextField>
          </div>

          <TextField className="w-full space-y-1.5" name="review-comment">
            <Label className="text-xs font-bold text-foreground">متن نظر شما</Label>
            <TextArea
              className={`${fieldClass} py-3`}
              maxLength={reviewLengths.body}
              onChange={(event) => change({ body: event.target.value })}
              placeholder="درباره کیفیت کالاها، بسته‌بندی و زمان تحویل نظر خود را بنویسید..."
              rows={3}
              value={draft.body}
              variant="secondary"
            />
          </TextField>

          <div className="flex flex-col items-center gap-3 text-center sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:text-right">
            <div className="text-xs font-bold" role="status">
              {notice ? <p className={notice.tone === "success" ? "text-primary" : "text-foreground"}>{notice.text}</p> : null}
            </div>

            <Button className="rounded-lg px-6 text-sm font-bold" isDisabled={isPending} size="lg" type="submit" variant="primary">
              <ChatRoundDots size={17} />
              {isPending ? "در حال ثبت..." : "ارسال و ثبت نظر"}
            </Button>
          </div>
        </div>
      </form>
    </section>
  );
}
