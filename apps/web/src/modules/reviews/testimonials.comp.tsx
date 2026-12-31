import { Star } from "@solar-icons/react-perf/category/like/Bold";
import { VerifiedCheck } from "@solar-icons/react-perf/category/money/Linear";
import { UserRounded } from "@solar-icons/react-perf/category/users/Linear";

import { BRAND_NAME, formatDate, formatNumber } from "@/shared/lib";

import type { PublicReview } from "./_api.types";

import { reviewRatings } from "./_bounds.constants";

function RatingStars({ rating }: { rating: number }) {
  return (
    <div aria-label={`${formatNumber(rating)} از ${formatNumber(reviewRatings.length)} ستاره`} className="flex items-center gap-0.5 text-primary" role="img">
      {reviewRatings.map((star) => (
        <Star key={star} className={star <= rating ? "text-primary" : "text-surface-tertiary"} size={15} />
      ))}
    </div>
  );
}

function TestimonialCard({ review }: { review: PublicReview }) {
  return (
    <article
      className="flex w-[290px] shrink-0 flex-col justify-between gap-4 rounded-3xl bg-default/60 p-5 sm:w-[340px] lg:w-[380px] lg:p-6"
      dir="rtl"
    >
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <RatingStars rating={review.rating} />
          <time
            className="rounded-[16px] bg-background px-2.5 py-1 text-[11px] font-bold text-muted lg:rounded-lg"
            dateTime={review.createdAt}
          >
            {formatDate(review.createdAt)}
          </time>
        </div>

        <p className="text-xs leading-relaxed text-foreground wrap-anywhere sm:text-sm">«{review.body}»</p>
      </div>

      <div className="flex items-center justify-between gap-2 pt-1">
        <div className="flex items-center gap-2.5">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-[16px] bg-primary text-primary-foreground lg:rounded-lg">
            <UserRounded size={16} />
          </span>
          <div>
            <p className="text-xs font-black text-foreground">{review.authorName}</p>
            <p className="text-[11px] text-muted">{review.city ?? `مشتری ${BRAND_NAME}`}</p>
          </div>
        </div>
        {review.isBuyer ? (
          <span className="inline-flex items-center gap-1 rounded-[16px] bg-primary/10 px-2 py-1 text-[10px] font-extrabold text-primary lg:rounded-lg">
            <VerifiedCheck size={13} />
            خریدار تأییدشده
          </span>
        ) : null}
      </div>
    </article>
  );
}

type MarqueeRowProps = { direction: "ltr" | "rtl"; reviews: readonly PublicReview[] };

function MarqueeRow({ direction, reviews }: MarqueeRowProps) {
  // The second copy closes the loop; it is no second list for a screen reader.
  return (
    <div className="marquee-container relative overflow-hidden py-1" data-marquee-direction={direction} dir="ltr">
      <div className={`marquee-track ${direction === "ltr" ? "marquee-track--ltr" : "marquee-track--rtl"}`}>
        {reviews.map((review) => <TestimonialCard key={`first-${review.id}`} review={review} />)}
        {reviews.map((review) => (
          <div key={`second-${review.id}`} aria-hidden="true" className="flex shrink-0">
            <TestimonialCard review={review} />
          </div>
        ))}
      </div>
    </div>
  );
}

/** The reviews that staff chose for the home page, in two rows that move against each other. Nothing while there are none. */
export function Testimonials({ reviews }: { reviews: readonly PublicReview[] }) {
  if (reviews.length === 0) return null;
  const middle = Math.ceil(reviews.length / 2);
  // The second row starts with the other half, so the same review never stands above itself.
  const secondRow = reviews.length > 1 ? [...reviews.slice(middle), ...reviews.slice(0, middle)] : reviews;

  return (
    <section aria-label="نظرات مشتریان" className="section-animate mx-auto max-w-7xl space-y-6 px-4 sm:px-6">
      <div className="flex flex-col items-center gap-3 text-center sm:flex-row sm:flex-wrap sm:items-end sm:justify-between sm:gap-4 sm:text-right">
        <div className="space-y-1.5">
          <h2 className="text-lg font-black text-foreground sm:text-2xl">نظرات مشتریان {BRAND_NAME}</h2>
          <p className="text-[11px] text-muted sm:text-sm">دیدگاه خریداران درباره تازگی اقلام، بسته‌بندی زنجیره سرد و سرعت ارسال</p>
        </div>
      </div>

      <div className="space-y-4">
        <MarqueeRow direction="ltr" reviews={reviews} />
        <MarqueeRow direction="rtl" reviews={secondRow} />
      </div>
    </section>
  );
}
