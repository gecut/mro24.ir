import { Star as StarFilled } from "@solar-icons/react-perf/category/like/Bold";
import { Star } from "@solar-icons/react-perf/category/like/Linear";

import { formatDate, formatNumber } from "@/shared/lib";

import type { OrderDetail } from "./_api.types";

const stars = [1, 2, 3, 4, 5];

/** What the member wrote about this order. */
export function OrderReviews({ reviews }: Pick<OrderDetail, "reviews">) {
  return (
    <div className="space-y-2 border-t border-dashed border-zinc-300 pt-3">
      <div className="flex items-center justify-between gap-2">
        <p className="font-extrabold text-foreground">نظرات ثبت‌شده برای این سفارش</p>
        {reviews.length > 0 ? <span className="text-[11px] font-bold text-primary">{formatNumber(reviews.length)} نظر</span> : null}
      </div>

      {reviews.length > 0 ? (
        <div className="space-y-2">
          {reviews.map((review) => (
            <div key={review.id} className="space-y-1.5 rounded-lg bg-default/60 p-3">
              <div className="flex items-center justify-between gap-2">
                <div aria-label={`${formatNumber(review.rating)} از ${formatNumber(stars.length)} ستاره`} className="flex items-center gap-0.5" role="img">
                  {stars.map((star) =>
                    star <= review.rating ? <StarFilled key={star} className="text-primary" size={14} /> : <Star key={star} className="text-muted/50" size={14} />,
                  )}
                </div>
                <span className="text-[10px] font-bold text-muted">{formatDate(review.createdAt)}</span>
              </div>
              <p className="text-xs leading-relaxed break-words text-foreground">{review.body}</p>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-[11px] text-muted">هنوز نظری برای این سفارش ثبت نشده است.</p>
      )}
    </div>
  );
}
