"use client";

import { StarIcon } from "@solar-icons/react/bold";
import { UserRoundedIcon, VerifiedCheckIcon } from "@solar-icons/react/linear";
import type { CustomerReview } from "@/data/home";
import { formatNumber } from "@/lib/format";

interface TestimonialsSectionProps {
  reviews: CustomerReview[];
}

function RatingStars({ rating }: { rating: number }) {
  return (
    <div className="flex items-center gap-0.5 text-primary">
      {[1, 2, 3, 4, 5].map((star) => (
        <StarIcon
          key={star}
          size={15}
          className={star <= rating ? "text-primary" : "text-surface-tertiary"}
        />
      ))}
    </div>
  );
}

function ReviewCard({ review }: { review: CustomerReview }) {
  return (
    <article
      dir="rtl"
      className="flex w-[290px] shrink-0 flex-col justify-between gap-4 rounded-3xl bg-default/60 p-5 sm:w-[340px] lg:w-[380px] lg:p-6"
    >
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <RatingStars rating={review.rating} />
          <span className="rounded-[16px] bg-background px-2.5 py-1 text-[11px] font-bold text-muted lg:rounded-lg">
            {review.date}
          </span>
        </div>

        <p className="text-xs leading-relaxed text-foreground sm:text-sm">
          «{review.comment}»
        </p>
      </div>

      <div className="flex items-center justify-between gap-2 pt-1">
        <div className="flex items-center gap-2.5">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-[16px] bg-primary text-primary-foreground lg:rounded-lg">
            <UserRoundedIcon size={16} />
          </span>
          <div>
            <p className="text-xs font-black text-foreground">
              {review.author}
            </p>
            <p className="text-[11px] text-muted">{review.city}</p>
          </div>
        </div>

        <span className="inline-flex items-center gap-1 rounded-[16px] bg-primary/10 px-2 py-1 text-[10px] font-extrabold text-primary lg:rounded-lg">
          <VerifiedCheckIcon size={13} />
          خریدار تأییدشده
        </span>
      </div>
    </article>
  );
}

function ReviewsMarqueeRow({
  reviews,
  direction,
  rowKey,
}: {
  reviews: CustomerReview[];
  direction: "ltr" | "rtl";
  rowKey: string;
}) {
  const trackClass =
    direction === "ltr" ? "marquee-track--ltr" : "marquee-track--rtl";

  return (
    <div
      dir="ltr"
      data-marquee-direction={direction}
      className="marquee-container relative overflow-hidden py-1"
    >
      <div className={`marquee-track ${trackClass}`}>
        {reviews.map((review) => (
          <ReviewCard key={`${rowKey}-a-${review.id}`} review={review} />
        ))}
        {reviews.map((review) => (
          <ReviewCard key={`${rowKey}-b-${review.id}`} review={review} />
        ))}
      </div>
    </div>
  );
}

export function TestimonialsSection({ reviews }: TestimonialsSectionProps) {
  const splitPoint = Math.ceil(reviews.length / 2);
  const secondaryRowReviews =
    reviews.length > 1
      ? [...reviews.slice(splitPoint), ...reviews.slice(0, splitPoint)]
      : reviews;

  return (
    <section
      aria-label="نظرات مشتریان"
      className="section-animate mx-auto max-w-7xl space-y-6 px-4 sm:px-6"
    >
      <div className="flex flex-col items-center gap-3 text-center sm:flex-row sm:flex-wrap sm:items-end sm:justify-between sm:gap-4 sm:text-right">
        <div className="space-y-1.5">
          <h2 className="text-lg font-black text-foreground sm:text-2xl">
            نظرات مشتریان مستر اُ
          </h2>
          <p className="text-[11px] text-muted sm:text-sm">
            دیدگاه خریداران درباره تازگی اقلام، بسته‌بندی زنجیره سرد و سرعت
            ارسال
          </p>
        </div>
      </div>

      {/* دو ردیف مارکی افقی خلاف جهت هم (چپ به راست و راست به چپ) */}
      <div className="space-y-4">
        <ReviewsMarqueeRow reviews={reviews} direction="ltr" rowKey="row-ltr" />
        <ReviewsMarqueeRow
          reviews={secondaryRowReviews}
          direction="rtl"
          rowKey="row-rtl"
        />
      </div>
    </section>
  );
}
