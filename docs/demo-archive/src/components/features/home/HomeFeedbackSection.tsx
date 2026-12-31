'use client'

import { FaqSection } from '@/components/features/home/FaqSection'
import { ReviewFormSection } from '@/components/features/home/ReviewFormSection'
import { TestimonialsSection } from '@/components/features/home/TestimonialsSection'
import type { CustomerReview, FaqItem } from '@/data/home'
import {
  useReviewsQuery,
  useSubmitReviewMutation,
} from '@/hooks/queries/useCatalogQueries'

interface HomeFeedbackSectionProps {
  initialReviews: CustomerReview[]
  faqs: FaqItem[]
}

/**
 * Coordinates interactive customer reviews via TanStack Query across the dual
 * testimonials marquees and the review submission form placed below FAQ.
 */
export function HomeFeedbackSection({
  initialReviews,
  faqs,
}: HomeFeedbackSectionProps) {
  const { data: reviews = initialReviews } = useReviewsQuery(initialReviews)
  const submitReviewMutation = useSubmitReviewMutation()

  const handleAddReview = async (payload: {
    author: string
    city?: string
    rating: number
    comment: string
  }) => {
    await submitReviewMutation.mutateAsync(payload)
  }

  return (
    <div className="space-y-12 md:space-y-14 lg:space-y-16">
      <TestimonialsSection reviews={reviews} />
      <FaqSection items={faqs} />
      <ReviewFormSection
        onAddReview={handleAddReview}
        isSubmitting={submitReviewMutation.isPending}
      />
    </div>
  )
}
