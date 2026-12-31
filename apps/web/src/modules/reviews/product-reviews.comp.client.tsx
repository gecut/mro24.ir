"use client";

import { StatusRegion } from "@/shared/ui";

import { ReviewFormPart } from "./_form-dialog-part.comp.client";
import { ReviewList } from "./_list.comp.client";
import { ReviewSummary } from "./_summary.comp.client";
import { type ProductReviewsOptions, useProductReviews } from "./product-reviews.feature.client";

export function ProductReviews(options: ProductReviewsOptions) {
  const { form, hasMore, isLoadFailed, loadMore, notice, rating, reviews, totalItems } = useProductReviews(options);

  return (
    <section aria-labelledby="reviews-heading" className="flex flex-col gap-5">
      {/* A block wrapper, so the empty live region adds no flex gap. The region stays mounted: the dialog closes on
          success, and the result outlives it. */}
      <div>
        <ReviewSummary
          onWriteReview={() => void form.open()}
          rating={rating}
          totalItems={totalItems}
        />
        <StatusRegion
          className="has-[>*:not(:empty)]:mt-4"
          message={notice}
        />
      </div>

      {/* Reviews List */}
      <ReviewList
        hasMore={hasMore}
        loadFailed={isLoadFailed}
        loadingMore={loadMore.isPending}
        loadMoreMessage={loadMore.error}
        onLoadMore={() => void loadMore.run()}
        reviews={reviews}
      />

      {/* Review Submission Modal using HeroUI v3 Modal */}
      <ReviewFormPart form={form} />
    </section>
  );
}
