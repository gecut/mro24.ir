import { formatDate } from "@/shared/lib";
import { SectionHeading } from "@/shared/ui";

import type { PublicReview } from "./_api.types";

/** What the buyers of a product said about their orders. */
export function ProductReviews({ reviews }: { reviews: readonly PublicReview[] }) {
  return (
    <section className="space-y-4 rounded-3xl bg-default/60 p-6">
      <SectionHeading title="نظرات مشتریان" />
      {reviews.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {reviews.map((review) => (
            <div key={String(review.id)} className="space-y-2 rounded-lg bg-background p-4">
              <div className="flex items-center justify-between text-xs">
                <span className="font-extrabold text-foreground">{review.authorName}</span>
                <time className="text-muted" dateTime={review.createdAt}>{formatDate(review.createdAt)}</time>
              </div>
              <p className="text-xs leading-relaxed text-muted wrap-anywhere">{review.body}</p>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-xs text-muted">هنوز دیدگاهی برای این محصول ثبت نشده است.</p>
      )}
    </section>
  );
}
