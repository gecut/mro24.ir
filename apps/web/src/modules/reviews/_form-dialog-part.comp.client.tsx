"use client";

import { LatePart } from "@/shared/ui";

import type { ProductReviewsFeature } from "./product-reviews.feature.client";

// Closed when the page opens, so it comes after the page or with the first opening.
const loadFormDialog = () => import("./_form-dialog.comp.client").then((module) => module.ReviewFormDialog);

/** The form of a review, loaded when it opens. */
export function ReviewFormPart({ form }: { form: ProductReviewsFeature["form"] }) {
  return (
    <LatePart isOpen={form.isOpen} load={loadFormDialog} onUnavailable={form.close}>
      {(ReviewFormDialog) => (
        <ReviewFormDialog
          body={form.body}
          bodyError={form.bodyError}
          condition={form.condition}
          explanation={form.explanation}
          isOpen={form.isOpen}
          message={form.notice}
          onBodyChange={form.setBody}
          onClose={form.close}
          onRatingChange={form.setRating}
          onSubmit={form.submit}
          onTitleChange={form.setTitle}
          pending={form.isPending}
          rating={form.rating}
          title={form.title}
          titleError={form.titleError}
        />
      )}
    </LatePart>
  );
}
