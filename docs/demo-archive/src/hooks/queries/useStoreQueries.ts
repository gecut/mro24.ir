'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  addressesApi,
  cartApi,
  ordersApi,
  profileApi,
  stockAlertsApi,
  wishlistApi,
  type PlaceOrderPayload,
} from '@/lib/api'
import { queryKeys } from '@/lib/query-keys'
import type { AuthMeResponse } from '@/types/auth'
import type { Address, UserProfile } from '@/types/user'

export function useCartQuery(enabled = true) {
  return useQuery({
    queryKey: queryKeys.cart.all,
    queryFn: ({ signal }) => cartApi.get(signal).then((res) => res.items),
    enabled,
    staleTime: 30 * 1000,
    retry: false,
  })
}

export function useAddressesQuery(enabled = true) {
  return useQuery({
    queryKey: queryKeys.addresses.all,
    queryFn: ({ signal }) => addressesApi.list(signal),
    enabled,
    staleTime: 60 * 1000,
    retry: false,
  })
}

export function useOrdersQuery(enabled = true) {
  return useQuery({
    queryKey: queryKeys.orders.all,
    queryFn: ({ signal }) => ordersApi.list(signal).then((res) => res.orders),
    enabled,
    staleTime: 30 * 1000,
    retry: false,
  })
}

export function useProfileQuery(enabled = true) {
  return useQuery({
    queryKey: queryKeys.profile.all,
    queryFn: ({ signal }) => profileApi.get(signal).then((res) => res.profile),
    enabled,
    staleTime: 60 * 1000,
    retry: false,
  })
}

export function useWishlistQuery(enabled = true) {
  return useQuery({
    queryKey: queryKeys.wishlist.all,
    queryFn: ({ signal }) =>
      wishlistApi.get(signal).then((res) => res.wishlistIds),
    enabled,
    staleTime: 60 * 1000,
    retry: false,
  })
}

export function useStockAlertsQuery(enabled = true) {
  return useQuery({
    queryKey: queryKeys.stockAlerts.all,
    queryFn: ({ signal }) =>
      stockAlertsApi.get(signal).then((res) => res.stockAlertIds),
    enabled,
    staleTime: 60 * 1000,
    retry: false,
  })
}

export function useAddToCartMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: cartApi.add,
    onSuccess: (data) => {
      queryClient.setQueryData(queryKeys.cart.all, data.items)
    },
  })
}

export function useUpdateCartMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: cartApi.update,
    onSuccess: (data) => {
      queryClient.setQueryData(queryKeys.cart.all, data.items)
    },
  })
}

export function useRemoveCartMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      productId,
      variantId,
    }: {
      productId?: string
      variantId?: string
    }) => cartApi.remove(productId, variantId),
    onSuccess: (data) => {
      queryClient.setQueryData(queryKeys.cart.all, data.items)
    },
  })
}

export function useCreateAddressMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (address: Omit<Address, 'id'>) => addressesApi.create(address),
    onSuccess: (data) => {
      queryClient.setQueryData(queryKeys.addresses.all, {
        addresses: data.addresses,
        selectedAddressId: data.selectedAddressId,
      })
    },
  })
}

export function useUpdateAddressMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: addressesApi.update,
    onSuccess: (data) => {
      queryClient.setQueryData(queryKeys.addresses.all, data)
    },
  })
}

export function useDeleteAddressMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => addressesApi.remove(id),
    onSuccess: (data) => {
      queryClient.setQueryData(queryKeys.addresses.all, data)
    },
  })
}

export function useUpdateProfileMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (profile: Partial<UserProfile>) => profileApi.update(profile),
    onSuccess: (data) => {
      queryClient.setQueryData(queryKeys.profile.all, data.profile)
      if (data.user) {
        queryClient.setQueryData<AuthMeResponse>(queryKeys.auth.me, {
          authenticated: true,
          user: data.user,
        })
      }
    },
  })
}

export function useToggleWishlistMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (productId: string) => wishlistApi.toggle(productId),
    onMutate: async (productId) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.wishlist.all })
      const previous =
        queryClient.getQueryData<string[]>(queryKeys.wishlist.all) ?? []
      const next = previous.includes(productId)
        ? previous.filter((id) => id !== productId)
        : [...previous, productId]
      queryClient.setQueryData(queryKeys.wishlist.all, next)
      return { previous }
    },
    onError: (_err, _productId, context) => {
      if (context?.previous) {
        queryClient.setQueryData(queryKeys.wishlist.all, context.previous)
      }
    },
    onSuccess: (data) => {
      queryClient.setQueryData(queryKeys.wishlist.all, data.wishlistIds)
    },
  })
}

export function useToggleStockAlertMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (productId: string) => stockAlertsApi.toggle(productId),
    onMutate: async (productId) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.stockAlerts.all })
      const previous =
        queryClient.getQueryData<string[]>(queryKeys.stockAlerts.all) ?? []
      const next = previous.includes(productId)
        ? previous.filter((id) => id !== productId)
        : [...previous, productId]
      queryClient.setQueryData(queryKeys.stockAlerts.all, next)
      return { previous }
    },
    onError: (_err, _productId, context) => {
      if (context?.previous) {
        queryClient.setQueryData(queryKeys.stockAlerts.all, context.previous)
      }
    },
    onSuccess: (data) => {
      queryClient.setQueryData(queryKeys.stockAlerts.all, data.stockAlertIds)
    },
  })
}

export function usePlaceOrderMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: PlaceOrderPayload) => ordersApi.place(payload),
    onSuccess: (data) => {
      queryClient.setQueryData(queryKeys.orders.all, data.orders)
      queryClient.setQueryData(queryKeys.cart.all, [])
    },
  })
}

export function useAddOrderReviewMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: {
      orderId: string
      rating: number
      comment: string
    }) => ordersApi.addReview(payload),
    onSuccess: (data) => {
      queryClient.setQueryData(queryKeys.orders.all, data.orders)
    },
  })
}
