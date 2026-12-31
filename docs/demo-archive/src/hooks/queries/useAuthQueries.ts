'use client'

import {
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from '@tanstack/react-query'
import { authApi, cartApi } from '@/lib/api'
import { clearLocalCart, getLocalCartSnapshot } from '@/lib/cart-storage'
import { queryKeys } from '@/lib/query-keys'
import type {
  AuthMeResponse,
  AuthUser,
  PasswordLoginPayload,
  RequestOtpPayload,
  ResetPasswordPayload,
  SetPasswordPayload,
  VerifyOtpPayload,
  VerifyResetOtpPayload,
} from '@/types/auth'

/**
 * Syncs authenticated user into TanStack Query cache, merges guest localStorage cart
 * into the server account cart, and refreshes user-scoped queries.
 */
export async function syncAuthenticatedSession(
  queryClient: QueryClient,
  user: AuthUser,
): Promise<void> {
  queryClient.setQueryData<AuthMeResponse>(queryKeys.auth.me, {
    authenticated: true,
    user,
  })

  const localGuestCart = getLocalCartSnapshot()
  if (localGuestCart.length > 0) {
    try {
      const merged = await cartApi.merge(localGuestCart)
      clearLocalCart()
      queryClient.setQueryData(queryKeys.cart.all, merged.items)
    } catch {
      // Keep local items intact if merge transiently fails
    }
  } else {
    await queryClient.invalidateQueries({ queryKey: queryKeys.cart.all })
  }

  await Promise.all([
    queryClient.invalidateQueries({ queryKey: queryKeys.addresses.all }),
    queryClient.invalidateQueries({ queryKey: queryKeys.orders.all }),
    queryClient.invalidateQueries({ queryKey: queryKeys.profile.all }),
    queryClient.invalidateQueries({ queryKey: queryKeys.wishlist.all }),
    queryClient.invalidateQueries({ queryKey: queryKeys.stockAlerts.all }),
  ])
}

/**
 * Clears all authenticated user caches when logging out or when a session expires.
 */
export function clearAuthenticatedCaches(queryClient: QueryClient): void {
  queryClient.setQueryData<AuthMeResponse>(queryKeys.auth.me, {
    authenticated: false,
    user: null,
  })
  queryClient.removeQueries({ queryKey: queryKeys.cart.all })
  queryClient.removeQueries({ queryKey: queryKeys.addresses.all })
  queryClient.removeQueries({ queryKey: queryKeys.orders.all })
  queryClient.removeQueries({ queryKey: queryKeys.profile.all })
  queryClient.removeQueries({ queryKey: queryKeys.wishlist.all })
  queryClient.removeQueries({ queryKey: queryKeys.stockAlerts.all })
}

export function useAuthQuery() {
  return useQuery({
    queryKey: queryKeys.auth.me,
    queryFn: ({ signal }) => authApi.me(signal),
    staleTime: 30 * 1000,
    retry: false,
  })
}

export function useRequestOtpMutation() {
  return useMutation({
    mutationFn: (payload: RequestOtpPayload) => authApi.requestOtp(payload),
  })
}

export function useVerifyOtpMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: VerifyOtpPayload) => authApi.verifyOtp(payload),
    onSuccess: async (data) => {
      await syncAuthenticatedSession(queryClient, data.user)
    },
  })
}

export function usePasswordLoginMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: PasswordLoginPayload) =>
      authApi.loginWithPassword(payload),
    onSuccess: async (data) => {
      await syncAuthenticatedSession(queryClient, data.user)
    },
  })
}

export function useVerifyResetOtpMutation() {
  return useMutation({
    mutationFn: (payload: VerifyResetOtpPayload) =>
      authApi.verifyResetOtp(payload),
  })
}

export function useResetPasswordMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: ResetPasswordPayload) =>
      authApi.resetPassword(payload),
    onSuccess: async (data) => {
      await syncAuthenticatedSession(queryClient, data.user)
    },
  })
}

export function useSetPasswordMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: SetPasswordPayload) => authApi.setPassword(payload),
    onSuccess: (data) => {
      queryClient.setQueryData<AuthMeResponse>(queryKeys.auth.me, {
        authenticated: true,
        user: data.user,
      })
    },
  })
}

export function useLogoutMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => authApi.logout(),
    onSuccess: () => {
      clearAuthenticatedCaches(queryClient)
    },
  })
}

export function useVerifySessionMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => authApi.verifySession(),
    onSuccess: (data) => {
      if (data.valid && data.user) {
        queryClient.setQueryData<AuthMeResponse>(queryKeys.auth.me, {
          authenticated: true,
          user: data.user,
        })
      } else {
        clearAuthenticatedCaches(queryClient)
      }
    },
  })
}
