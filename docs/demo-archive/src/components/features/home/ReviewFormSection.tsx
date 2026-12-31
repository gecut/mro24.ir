"use client";

import { useState } from "react";
import {
  Button,
  Input,
  Label,
  TextArea,
  TextField,
  toast,
} from "@heroui/react";
import { StarIcon as StarBoldIcon } from "@solar-icons/react/bold";
import {
  ChatRoundDotsIcon,
  StarIcon as StarLinearIcon,
} from "@solar-icons/react/linear";
import { formatNumber } from "@/lib/format";

interface ReviewFormSectionProps {
  onAddReview: (payload: {
    author: string;
    city?: string;
    rating: number;
    comment: string;
  }) => Promise<void> | void;
  isSubmitting?: boolean;
}

/**
 * Standalone customer review submission form positioned below FAQ,
 * persisting submissions via TanStack Query to /api/reviews.
 */
export function ReviewFormSection({
  onAddReview,
  isSubmitting = false,
}: ReviewFormSectionProps) {
  const [authorName, setAuthorName] = useState("");
  const [city, setCity] = useState("");
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authorName.trim() || !comment.trim()) {
      setError("لطفاً نام و متن نظر خود را وارد کنید.");
      setFeedback("");
      toast.warning("لطفاً نام و متن نظر خود را وارد کنید.");
      return;
    }

    try {
      await onAddReview({
        author: authorName.trim(),
        city: city.trim() || "مشتری مستر اُ",
        rating,
        comment: comment.trim(),
      });

      setAuthorName("");
      setCity("");
      setRating(5);
      setComment("");
      setError("");
      setFeedback("نظر شما با موفقیت ثبت و به فهرست نظرات اضافه شد.");
      toast.success("نظر شما با موفقیت ثبت شد", {
        description: "دیدگاه شما به فهرست نظرات مشتریان اضافه شد.",
      });
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "خطا در ثبت نظر. دوباره تلاش کنید.";
      setError(msg);
      toast.danger("ثبت نظر ناموفق بود", { description: msg });
    }
  };

  return (
    <section
      aria-label="ثبت نظر مشتری"
      className="section-animate mx-auto max-w-7xl px-4 sm:px-6"
    >
      <form
        onSubmit={handleSubmitReview}
        className="space-y-4 rounded-3xl bg-default/60 p-6 lg:grid lg:grid-cols-12 lg:items-start lg:gap-8 lg:space-y-0"
      >
        <div className="flex flex-col items-center gap-3 text-center sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:text-right lg:col-span-4 lg:flex-col lg:items-start lg:gap-4">
          <div className="space-y-1">
            <h2 className="text-base font-black text-foreground sm:text-lg lg:text-xl">
              نظر خود را ثبت کنید
            </h2>
            <p className="text-xs leading-relaxed text-muted sm:text-sm">
              تجربه خرید خود را بنویسید تا در بخش نظرات مشتریان نمایش داده شود.
            </p>
          </div>

          <div
            aria-label="امتیاز شما از ۱ تا ۵"
            className="flex items-center gap-1"
          >
            {[1, 2, 3, 4, 5].map((value) => {
              const isSelected = value <= rating;
              return (
                <button
                  key={value}
                  type="button"
                  aria-label={`${formatNumber(value)} ستاره`}
                  onClick={() => setRating(value)}
                  className="flex size-9 cursor-pointer items-center justify-center bg-transparent p-0 transition-transform hover:scale-110 active:scale-95"
                >
                  {isSelected ? (
                    <StarBoldIcon size={22} className="text-primary" />
                  ) : (
                    <StarLinearIcon
                      size={22}
                      className="text-muted/60 hover:text-primary"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-4 lg:col-span-8">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <TextField name="review-author" className="w-full space-y-1.5">
              <Label className="text-xs font-bold text-foreground">
                نام و نام خانوادگی
              </Label>
              <Input
                variant="secondary"
                placeholder="مثلاً علی رضایی"
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                className="w-full rounded-lg bg-background px-4 text-sm text-foreground placeholder:text-field-placeholder"
              />
            </TextField>

            <TextField name="review-city" className="w-full space-y-1.5">
              <Label className="text-xs font-bold text-foreground">
                شهر یا محله (اختیاری)
              </Label>
              <Input
                variant="secondary"
                placeholder="مثلاً تهران، سعادت‌آباد"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full rounded-lg bg-background px-4 text-sm text-foreground placeholder:text-field-placeholder"
              />
            </TextField>
          </div>

          <TextField name="review-comment" className="w-full space-y-1.5">
            <Label className="text-xs font-bold text-foreground">
              متن نظر شما
            </Label>
            <TextArea
              variant="secondary"
              rows={3}
              placeholder="درباره کیفیت کالاها، بسته‌بندی و زمان تحویل نظر خود را بنویسید..."
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              className="w-full rounded-lg bg-background px-4 py-3 text-sm text-foreground placeholder:text-field-placeholder"
            />
          </TextField>

          <div className="flex flex-col items-center gap-3 text-center sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:text-right">
            <div className="text-xs font-bold">
              {error ? <p className="text-foreground">{error}</p> : null}
              {feedback ? <p className="text-primary">{feedback}</p> : null}
            </div>

            <Button
              type="submit"
              size="lg"
              variant="primary"
              isDisabled={isSubmitting}
              className="rounded-lg px-6 text-sm font-bold"
            >
              <ChatRoundDotsIcon size={17} />
              {isSubmitting ? "در حال ثبت..." : "ارسال و ثبت نظر"}
            </Button>
          </div>
        </div>
      </form>
    </section>
  );
}
