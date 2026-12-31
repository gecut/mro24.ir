'use client'

import {
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import type { CustomerReview } from '@/data/home'
import {
  contactApi,
  discountApi,
  productsApi,
  reviewsApi,
  type ProductsQueryParams,
  type ProductsResponse,
} from '@/lib/api'
import { queryKeys } from '@/lib/query-keys'
import type { Product } from '@/types/product'

export function useProductsQuery(
  params: ProductsQueryParams = {},
  enabled = true,
) {
  return useQuery<ProductsResponse>({
    queryKey: queryKeys.products.list(params),
    queryFn: ({ signal }) => productsApi.list(params, signal),
    placeholderData: (previousData) => previousData,
    staleTime: 60 * 1000,
    enabled,
  })
}

export function useLiveSearchQuery(query: string, limit = 6) {
  const trimmed = query.trim()
  return useQuery<Product[]>({
    queryKey: queryKeys.products.list({ q: trimmed, limit }),
    queryFn: ({ signal }) =>
      productsApi.list({ q: trimmed, limit }, signal).then((res) => res.items),
    enabled: trimmed.length > 0,
    placeholderData: (previousData) => previousData,
    staleTime: 30 * 1000,
  })
}

export function useReviewsQuery(initialReviews?: CustomerReview[]) {
  return useQuery({
    queryKey: queryKeys.reviews.all,
    queryFn: ({ signal }) =>
      reviewsApi.list(signal).then((res) => res.reviews),
    initialData: initialReviews,
    staleTime: 60 * 1000,
  })
}

export function useSubmitReviewMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: reviewsApi.create,
    onSuccess: (data) => {
      queryClient.setQueryData(queryKeys.reviews.all, data.reviews)
    },
  })
}

export function useSubmitContactMutation() {
  return useMutation({
    mutationFn: contactApi.send,
  })
}

export function useValidateDiscountMutation() {
  return useMutation({
    mutationFn: discountApi.validate,
  })
}
