'use client'

import {
  createContext,
  useCallback,
  useMemo,
  useState,
  useSyncExternalStore,
} from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { useQueryClient } from '@tanstack/react-query'
import { I18nProvider, Toast, toast } from '@heroui/react'
import { AuthModal } from '@/components/features/auth/AuthModal'
import { PRODUCTS } from '@/data/products'
import {
  clearAuthenticatedCaches,
  useAuthQuery,
  useLogoutMutation,
  useVerifySessionMutation,
} from '@/hooks/queries/useAuthQueries'
import { useProductsQuery } from '@/hooks/queries/useCatalogQueries'
import {
  useAddToCartMutation,
  useAddressesQuery,
  useCartQuery,
  useCreateAddressMutation,
  useDeleteAddressMutation,
  useOrdersQuery,
  usePlaceOrderMutation,
  useProfileQuery,
  useRemoveCartMutation,
  useStockAlertsQuery,
  useToggleStockAlertMutation,
  useToggleWishlistMutation,
  useUpdateAddressMutation,
  useUpdateCartMutation,
  useUpdateProfileMutation,
  useWishlistQuery,
} from '@/hooks/queries/useStoreQueries'
import {
  ApiError,
  type AddressesResponse,
  type PlaceOrderPayload,
} from '@/lib/api'
import {
  clearLocalCart,
  getLocalCartSnapshot,
  getServerCartSnapshot,
  subscribeLocalCart,
  writeLocalCart,
} from '@/lib/cart-storage'
import { sanitizeRedirectPath } from '@/lib/phone'
import {
  getVariantById,
  isVariantAvailable,
  normalizeVariantQuantity,
} from '@/lib/product'
import { queryKeys } from '@/lib/query-keys'
import type {
  AuthModalOptions,
  AuthUser,
  SessionVerifyResponse,
} from '@/types/auth'
import type { CartItem } from '@/types/cart'
import type { Order } from '@/types/order'
import type { Product } from '@/types/product'
import type { Address, UserProfile } from '@/types/user'

const EMPTY_PROFILE: UserProfile = {
  id: '',
  fullName: '',
  phone: '',
  email: '',
}

export interface StoreContextValue {
  authUser: AuthUser | null
  isAuthenticated: boolean
  isAuthLoading: boolean
  openAuthModal: (options?: AuthModalOptions) => void
  closeAuthModal: () => void
  verifyServerSession: () => Promise<SessionVerifyResponse>
  isVerifyingSession: boolean
  logout: () => Promise<void>
  isLoggingOut: boolean
  cartItems: CartItem[]
  cartCount: number
  cartSubtotal: number
  activeProductSheet: Product | null
  openProductSheet: (product: Product) => void
  closeProductSheet: () => void
  addToCart: (product: Product, quantity?: number, variantId?: string) => void
  updateCartQuantity: (
    productId: string,
    delta: number,
    variantId?: string,
  ) => void
  setCartQuantity: (
    productId: string,
    quantity: number,
    variantId?: string,
  ) => void
  removeFromCart: (productId: string, variantId?: string) => void
  clearCart: () => void
  addresses: Address[]
  selectedAddressId: string
  selectedAddress: Address | undefined
  setSelectedAddressId: (id: string) => void
  addAddress: (address: Omit<Address, 'id'>) => Address | null
  updateAddress: (address: Address) => void
  deleteAddress: (id: string) => void
  wishlistIds: string[]
  toggleWishlist: (productId: string) => void
  stockAlertIds: string[]
  toggleStockAlert: (productId: string) => void
  profile: UserProfile
  updateProfile: (profile: Partial<UserProfile>) => Promise<UserProfile | undefined>
  orders: Order[]
  placeOrder: (params: Omit<PlaceOrderPayload, 'items'>) => Promise<Order>
  isPlacingOrder: boolean
}

export const StoreContext = createContext<StoreContextValue | null>(null)

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const queryClient = useQueryClient()
  const router = useRouter()
  const pathname = usePathname()

  const [activeProductSheet, setActiveProductSheet] = useState<Product | null>(
    null,
  )
  const [authModalState, setAuthModalState] = useState<{
    isOpen: boolean
    options: AuthModalOptions | null
  }>({
    isOpen: false,
    options: null,
  })

  const authQuery = useAuthQuery()
  const authUser = authQuery.data?.authenticated ? authQuery.data.user : null
  const isAuthenticated = Boolean(authUser)
  const isAuthLoading = authQuery.isPending

  const logoutMutation = useLogoutMutation()
  const verifySessionMutation = useVerifySessionMutation()

  const openAuthModal = useCallback((options?: AuthModalOptions) => {
    setAuthModalState({
      isOpen: true,
      options: options ?? null,
    })
  }, [])

  const closeAuthModal = useCallback(() => {
    setAuthModalState((prev) => ({
      ...prev,
      isOpen: false,
    }))
  }, [])

  const handleSessionExpiredError = useCallback(
    (error: unknown, retryOptions?: AuthModalOptions) => {
      if (error instanceof ApiError && error.status === 401) {
        clearAuthenticatedCaches(queryClient)
        openAuthModal({
          reason:
            error.message ||
            'نشست کاربری شما منقضی شده است. لطفاً دوباره وارد شوید.',
          ...retryOptions,
        })
        return true
      }
      return false
    },
    [openAuthModal, queryClient],
  )

  // Guest cart persisted in localStorage; merged into account cart upon login
  const localCartEntries = useSyncExternalStore(
    subscribeLocalCart,
    getLocalCartSnapshot,
    getServerCartSnapshot,
  )

  // Live catalog via TanStack Query so guest cart prices & availability stay up to date
  const productsQuery = useProductsQuery(
    {},
    !isAuthenticated && localCartEntries.length > 0,
  )
  const catalogProducts = useMemo(
    () => productsQuery.data?.items ?? PRODUCTS,
    [productsQuery.data],
  )

  const productMap = useMemo(
    () => new Map(catalogProducts.map((product) => [product.id, product])),
    [catalogProducts],
  )

  const guestCartItems = useMemo<CartItem[]>(() => {
    const hydrated: CartItem[] = []
    for (const entry of localCartEntries) {
      const product = productMap.get(entry.productId)
      if (!product || entry.quantity <= 0) continue
      const variant = getVariantById(product, entry.variantId)
      hydrated.push({
        product,
        variantId: variant.id,
        quantity: entry.quantity,
      })
    }
    return hydrated
  }, [localCartEntries, productMap])

  // User-scoped queries only execute when authenticated
  const serverCartQuery = useCartQuery(isAuthenticated)
  const addressesQuery = useAddressesQuery(isAuthenticated)
  const ordersQuery = useOrdersQuery(isAuthenticated)
  const profileQuery = useProfileQuery(isAuthenticated)
  const wishlistQuery = useWishlistQuery(isAuthenticated)
  const stockAlertsQuery = useStockAlertsQuery(isAuthenticated)

  const addToCartMutation = useAddToCartMutation()
  const updateCartMutation = useUpdateCartMutation()
  const removeCartMutation = useRemoveCartMutation()
  const createAddressMutation = useCreateAddressMutation()
  const updateAddressMutation = useUpdateAddressMutation()
  const deleteAddressMutation = useDeleteAddressMutation()
  const updateProfileMutation = useUpdateProfileMutation()
  const toggleWishlistMutation = useToggleWishlistMutation()
  const toggleStockAlertMutation = useToggleStockAlertMutation()
  const placeOrderMutation = usePlaceOrderMutation()

  const cartItems = useMemo<CartItem[]>(
    () => (isAuthenticated ? (serverCartQuery.data ?? []) : guestCartItems),
    [guestCartItems, isAuthenticated, serverCartQuery.data],
  )

  const addresses = useMemo(
    () => (isAuthenticated ? (addressesQuery.data?.addresses ?? []) : []),
    [addressesQuery.data, isAuthenticated],
  )
  const selectedAddressId = isAuthenticated
    ? (addressesQuery.data?.selectedAddressId ?? addresses[0]?.id ?? '')
    : ''
  const wishlistIds = useMemo(
    () => (isAuthenticated ? (wishlistQuery.data ?? []) : []),
    [isAuthenticated, wishlistQuery.data],
  )
  const stockAlertIds = useMemo(
    () => (isAuthenticated ? (stockAlertsQuery.data ?? []) : []),
    [isAuthenticated, stockAlertsQuery.data],
  )
  const profile = useMemo<UserProfile>(() => {
    if (!isAuthenticated) return EMPTY_PROFILE
    if (profileQuery.data) return profileQuery.data
    if (authUser) {
      return {
        id: authUser.id,
        fullName: authUser.fullName,
        phone: authUser.phone,
        email: authUser.email,
      }
    }
    return EMPTY_PROFILE
  }, [authUser, isAuthenticated, profileQuery.data])

  const orders = useMemo(
    () => (isAuthenticated ? (ordersQuery.data ?? []) : []),
    [isAuthenticated, ordersQuery.data],
  )

  const handleModalAuthenticated = useCallback(
    (result: { user: AuthUser; isNewUser: boolean }) => {
      const options = authModalState.options
      setAuthModalState({ isOpen: false, options: null })

      if (options?.onAuthenticated) {
        options.onAuthenticated(result)
        return
      }

      if (options?.redirectTo) {
        const destination = sanitizeRedirectPath(options.redirectTo, '/dashboard')
        router.push(destination)
        router.refresh()
      }
    },
    [authModalState.options, router],
  )

  const verifyServerSession = useCallback(async () => {
    return verifySessionMutation.mutateAsync()
  }, [verifySessionMutation])

  const logout = useCallback(async () => {
    await logoutMutation.mutateAsync()
    toast.info('از حساب کاربری خارج شدید')
    if (pathname.startsWith('/dashboard')) {
      router.replace('/')
    }
    router.refresh()
  }, [logoutMutation, pathname, router])

  const addToCart = useCallback(
    (product: Product, quantity?: number, variantId?: string) => {
      const variant = getVariantById(product, variantId)
      const requestedQty = quantity ?? variant.sellingUnit.minQty
      if (!isVariantAvailable(variant) || requestedQty <= 0) return

      if (isAuthenticated) {
        const current =
          queryClient.getQueryData<CartItem[]>(queryKeys.cart.all) ?? []
        const existing = current.find(
          (entry) =>
            entry.product.id === product.id && entry.variantId === variant.id,
        )
        const nextQuantity = normalizeVariantQuantity(
          existing ? existing.quantity + requestedQty : requestedQty,
          variant,
        )
        if (nextQuantity <= 0) return

        const nextItems = existing
          ? current.map((entry) =>
              entry.product.id === product.id && entry.variantId === variant.id
                ? { ...entry, quantity: nextQuantity }
                : entry,
            )
          : [...current, { product, variantId: variant.id, quantity: nextQuantity }]

        queryClient.setQueryData<CartItem[]>(queryKeys.cart.all, nextItems)
        addToCartMutation.mutate(
          {
            productId: product.id,
            variantId: variant.id,
            quantity: requestedQty,
          },
          {
            onError: (error) => {
              if (error instanceof ApiError && error.status === 401) {
                clearAuthenticatedCaches(queryClient)
                // Preserve the item in guest localStorage cart so nothing is lost
                const local = getLocalCartSnapshot()
                writeLocalCart([
                  ...local,
                  {
                    productId: product.id,
                    variantId: variant.id,
                    quantity: requestedQty,
                  },
                ])
              } else {
                queryClient.setQueryData(queryKeys.cart.all, current)
              }
            },
          },
        )
        toast.success('به سبد خرید اضافه شد', {
          description: product.title,
        })
        return
      }

      const current = getLocalCartSnapshot()
      const existing = current.find(
        (entry) =>
          entry.productId === product.id && entry.variantId === variant.id,
      )
      const nextQuantity = normalizeVariantQuantity(
        existing ? existing.quantity + requestedQty : requestedQty,
        variant,
      )
      if (nextQuantity <= 0) return

      const nextEntries = existing
        ? current.map((entry) =>
            entry.productId === product.id && entry.variantId === variant.id
              ? { ...entry, quantity: nextQuantity }
              : entry,
          )
        : [
            ...current,
            {
              productId: product.id,
              variantId: variant.id,
              quantity: nextQuantity,
            },
          ]

      writeLocalCart(nextEntries)
      toast.success('به سبد خرید اضافه شد', {
        description: product.title,
      })
    },
    [addToCartMutation, isAuthenticated, queryClient],
  )

  const updateCartQuantity = useCallback(
    (productId: string, delta: number, variantId?: string) => {
      if (isAuthenticated) {
        const current =
          queryClient.getQueryData<CartItem[]>(queryKeys.cart.all) ?? []
        const nextItems = current
          .map((entry) => {
            const matches =
              entry.product.id === productId &&
              (!variantId || entry.variantId === variantId)
            if (!matches) return entry
            const variant = getVariantById(entry.product, entry.variantId)
            return {
              ...entry,
              quantity: normalizeVariantQuantity(entry.quantity + delta, variant),
            }
          })
          .filter((entry) => entry.quantity > 0)

        queryClient.setQueryData<CartItem[]>(queryKeys.cart.all, nextItems)
        updateCartMutation.mutate(
          { productId, variantId, delta },
          {
            onError: (error) => {
              if (!handleSessionExpiredError(error)) {
                queryClient.setQueryData(queryKeys.cart.all, current)
              }
            },
          },
        )
        return
      }

      const product = productMap.get(productId)
      const current = getLocalCartSnapshot()
      const nextEntries = current
        .map((entry) => {
          const matches =
            entry.productId === productId &&
            (!variantId || entry.variantId === variantId)
          if (!matches) return entry

          const nextRaw = entry.quantity + delta
          if (!product) {
            return { ...entry, quantity: Math.max(0, nextRaw) }
          }
          const variant = getVariantById(product, entry.variantId)
          return {
            ...entry,
            quantity: normalizeVariantQuantity(nextRaw, variant),
          }
        })
        .filter((entry) => entry.quantity > 0)

      writeLocalCart(nextEntries)
    },
    [
      handleSessionExpiredError,
      isAuthenticated,
      productMap,
      queryClient,
      updateCartMutation,
    ],
  )

  const setCartQuantity = useCallback(
    (productId: string, quantity: number, variantId?: string) => {
      if (isAuthenticated) {
        const current =
          queryClient.getQueryData<CartItem[]>(queryKeys.cart.all) ?? []
        const matchesEntry = (entry: CartItem) =>
          entry.product.id === productId &&
          (!variantId || entry.variantId === variantId)

        if (!Number.isFinite(quantity) || quantity <= 0) {
          queryClient.setQueryData<CartItem[]>(
            queryKeys.cart.all,
            current.filter((entry) => !matchesEntry(entry)),
          )
          removeCartMutation.mutate(
            { productId, variantId },
            {
              onError: (error) => {
                if (!handleSessionExpiredError(error)) {
                  queryClient.setQueryData(queryKeys.cart.all, current)
                }
              },
            },
          )
          return
        }

        const nextItems = current
          .map((entry) => {
            if (!matchesEntry(entry)) return entry
            const variant = getVariantById(entry.product, entry.variantId)
            return {
              ...entry,
              quantity: normalizeVariantQuantity(quantity, variant),
            }
          })
          .filter((entry) => entry.quantity > 0)

        queryClient.setQueryData<CartItem[]>(queryKeys.cart.all, nextItems)
        updateCartMutation.mutate(
          { productId, variantId, quantity },
          {
            onError: (error) => {
              if (!handleSessionExpiredError(error)) {
                queryClient.setQueryData(queryKeys.cart.all, current)
              }
            },
          },
        )
        return
      }

      const current = getLocalCartSnapshot()
      const matchesEntry = (entry: { productId: string; variantId: string }) =>
        entry.productId === productId &&
        (!variantId || entry.variantId === variantId)

      if (!Number.isFinite(quantity) || quantity <= 0) {
        writeLocalCart(current.filter((entry) => !matchesEntry(entry)))
        return
      }

      const product = productMap.get(productId)
      const nextEntries = current
        .map((entry) => {
          if (!matchesEntry(entry)) return entry
          if (!product) {
            return { ...entry, quantity }
          }
          const variant = getVariantById(product, entry.variantId)
          return {
            ...entry,
            quantity: normalizeVariantQuantity(quantity, variant),
          }
        })
        .filter((entry) => entry.quantity > 0)

      writeLocalCart(nextEntries)
    },
    [
      handleSessionExpiredError,
      isAuthenticated,
      productMap,
      queryClient,
      removeCartMutation,
      updateCartMutation,
    ],
  )

  const removeFromCart = useCallback(
    (productId: string, variantId?: string) => {
      if (isAuthenticated) {
        const current =
          queryClient.getQueryData<CartItem[]>(queryKeys.cart.all) ?? []
        queryClient.setQueryData<CartItem[]>(
          queryKeys.cart.all,
          current.filter((entry) =>
            variantId
              ? !(entry.product.id === productId && entry.variantId === variantId)
              : entry.product.id !== productId,
          ),
        )
        removeCartMutation.mutate(
          { productId, variantId },
          {
            onError: (error) => {
              if (!handleSessionExpiredError(error)) {
                queryClient.setQueryData(queryKeys.cart.all, current)
              }
            },
          },
        )
        toast.info('کالا از سبد خرید حذف شد')
        return
      }

      const current = getLocalCartSnapshot()
      writeLocalCart(
        current.filter((entry) =>
          variantId
            ? !(entry.productId === productId && entry.variantId === variantId)
            : entry.productId !== productId,
        ),
      )
      toast.info('کالا از سبد خرید حذف شد')
    },
    [
      handleSessionExpiredError,
      isAuthenticated,
      queryClient,
      removeCartMutation,
    ],
  )

  const clearCart = useCallback(() => {
    if (isAuthenticated) {
      queryClient.setQueryData<CartItem[]>(queryKeys.cart.all, [])
      removeCartMutation.mutate({})
    }
    clearLocalCart()
  }, [isAuthenticated, queryClient, removeCartMutation])

  const openProductSheet = useCallback((product: Product) => {
    setActiveProductSheet(product)
  }, [])

  const closeProductSheet = useCallback(() => {
    setActiveProductSheet(null)
  }, [])

  const setSelectedAddressId = useCallback(
    (id: string) => {
      if (!isAuthenticated) {
        openAuthModal({
          reason: 'برای انتخاب و مدیریت آدرس‌ها وارد حساب کاربری خود شوید.',
        })
        return
      }
      queryClient.setQueryData<AddressesResponse>(
        queryKeys.addresses.all,
        (prev) => ({
          addresses: prev?.addresses ?? addresses,
          selectedAddressId: id,
        }),
      )
      updateAddressMutation.mutate(
        { selectedAddressId: id },
        {
          onError: (error) => {
            handleSessionExpiredError(error)
          },
        },
      )
    },
    [
      addresses,
      handleSessionExpiredError,
      isAuthenticated,
      openAuthModal,
      queryClient,
      updateAddressMutation,
    ],
  )

  const addAddress = useCallback(
    (address: Omit<Address, 'id'>): Address | null => {
      if (!isAuthenticated) {
        openAuthModal({
          reason: 'برای ثبت آدرس جدید وارد حساب کاربری خود شوید.',
        })
        return null
      }
      const optimistic: Address = {
        ...address,
        id: `addr-${Date.now()}`,
      }
      queryClient.setQueryData<AddressesResponse>(
        queryKeys.addresses.all,
        (prev) => ({
          addresses: [...(prev?.addresses ?? addresses), optimistic],
          selectedAddressId: optimistic.id,
        }),
      )
      createAddressMutation.mutate(address, {
        onError: (error) => {
          if (!handleSessionExpiredError(error)) {
            toast.danger('ثبت آدرس ناموفق بود')
            void queryClient.invalidateQueries({
              queryKey: queryKeys.addresses.all,
            })
          }
        },
      })
      toast.success('آدرس جدید ثبت و انتخاب شد', {
        description: `${optimistic.title} — ${optimistic.city}`,
      })
      return optimistic
    },
    [
      addresses,
      createAddressMutation,
      handleSessionExpiredError,
      isAuthenticated,
      openAuthModal,
      queryClient,
    ],
  )

  const updateAddress = useCallback(
    (updated: Address) => {
      if (!isAuthenticated) {
        openAuthModal({
          reason: 'برای ویرایش آدرس وارد حساب کاربری خود شوید.',
        })
        return
      }
      queryClient.setQueryData<AddressesResponse>(
        queryKeys.addresses.all,
        (prev) => ({
          addresses: (prev?.addresses ?? addresses).map((addr) =>
            addr.id === updated.id ? updated : addr,
          ),
          selectedAddressId: prev?.selectedAddressId ?? selectedAddressId,
        }),
      )
      updateAddressMutation.mutate(
        { address: updated },
        {
          onError: (error) => {
            handleSessionExpiredError(error)
          },
        },
      )
      toast.success('آدرس با موفقیت ویرایش شد')
    },
    [
      addresses,
      handleSessionExpiredError,
      isAuthenticated,
      openAuthModal,
      queryClient,
      selectedAddressId,
      updateAddressMutation,
    ],
  )

  const deleteAddress = useCallback(
    (id: string) => {
      if (!isAuthenticated) {
        openAuthModal({
          reason: 'برای حذف آدرس وارد حساب کاربری خود شوید.',
        })
        return
      }
      queryClient.setQueryData<AddressesResponse>(
        queryKeys.addresses.all,
        (prev) => {
          const nextAddresses = (prev?.addresses ?? addresses).filter(
            (addr) => addr.id !== id,
          )
          const nextSelected =
            prev?.selectedAddressId === id
              ? (nextAddresses[0]?.id ?? '')
              : (prev?.selectedAddressId ?? '')
          return {
            addresses: nextAddresses,
            selectedAddressId: nextSelected,
          }
        },
      )
      deleteAddressMutation.mutate(id, {
        onError: (error) => {
          handleSessionExpiredError(error)
        },
      })
      toast.info('آدرس حذف شد')
    },
    [
      addresses,
      deleteAddressMutation,
      handleSessionExpiredError,
      isAuthenticated,
      openAuthModal,
      queryClient,
    ],
  )

  const toggleWishlist = useCallback(
    (productId: string) => {
      if (!isAuthenticated) {
        toast.info('ورود به حساب کاربری لازم است', {
          description: 'برای افزودن محصول به علاقه‌مندی‌ها ابتدا وارد شوید.',
        })
        openAuthModal({
          reason:
            'برای افزودن محصول به فهرست علاقه‌مندی‌ها، لطفاً وارد حساب کاربری خود شوید.',
          onAuthenticated: () => {
            toggleWishlistMutation.mutate(productId, {
              onSuccess: (data) => {
                if (data.added) {
                  toast.success('به فهرست علاقه‌مندی‌ها اضافه شد')
                }
              },
            })
          },
        })
        return
      }

      const exists = wishlistIds.includes(productId)
      toggleWishlistMutation.mutate(productId, {
        onError: (error) => {
          handleSessionExpiredError(error, {
            reason:
              'نشست شما منقضی شده است. برای تغییر علاقه‌مندی‌ها دوباره وارد شوید.',
          })
        },
      })
      if (exists) {
        toast.info('از فهرست علاقه‌مندی‌ها حذف شد')
      } else {
        toast.success('به فهرست علاقه‌مندی‌ها اضافه شد')
      }
    },
    [
      handleSessionExpiredError,
      isAuthenticated,
      openAuthModal,
      toggleWishlistMutation,
      wishlistIds,
    ],
  )

  const toggleStockAlert = useCallback(
    (productId: string) => {
      if (!isAuthenticated) {
        toast.info('ورود به حساب کاربری لازم است', {
          description: 'برای اطلاع‌رسانی موجودی کالا ابتدا وارد شوید.',
        })
        openAuthModal({
          reason:
            'برای فعال‌سازی اطلاع‌رسانی موجودی کالا، لطفاً وارد حساب کاربری خود شوید.',
          onAuthenticated: () => {
            toggleStockAlertMutation.mutate(productId, {
              onSuccess: (data) => {
                if (data.active) {
                  toast.success('اطلاع‌رسانی موجودی فعال شد', {
                    description:
                      'به‌محض موجود شدن کالا به شما اطلاع می‌دهیم.',
                  })
                }
              },
            })
          },
        })
        return
      }

      const exists = stockAlertIds.includes(productId)
      toggleStockAlertMutation.mutate(productId, {
        onError: (error) => {
          handleSessionExpiredError(error)
        },
      })
      if (exists) {
        toast.info('اطلاع‌رسانی موجودی غیرفعال شد')
      } else {
        toast.success('اطلاع‌رسانی موجودی فعال شد', {
          description: 'به‌محض موجود شدن کالا به شما اطلاع می‌دهیم.',
        })
      }
    },
    [
      handleSessionExpiredError,
      isAuthenticated,
      openAuthModal,
      stockAlertIds,
      toggleStockAlertMutation,
    ],
  )

  const updateProfile = useCallback(
    async (
      nextProfile: Partial<UserProfile>,
    ): Promise<UserProfile | undefined> => {
      if (!isAuthenticated) {
        openAuthModal({
          reason: 'برای ویرایش پروفایل وارد حساب کاربری خود شوید.',
        })
        return undefined
      }

      try {
        const result = await updateProfileMutation.mutateAsync(nextProfile)
        return result.profile
      } catch (error) {
        handleSessionExpiredError(error)
        throw error
      }
    },
    [
      handleSessionExpiredError,
      isAuthenticated,
      openAuthModal,
      updateProfileMutation,
    ],
  )

  const cartCount = useMemo(
    () =>
      cartItems.reduce((sum, item) => {
        const variant = getVariantById(item.product, item.variantId)
        const itemCount =
          variant.sellingUnit.type === 'weight' ? 1 : item.quantity
        return sum + itemCount
      }, 0),
    [cartItems],
  )

  const cartSubtotal = useMemo(
    () =>
      cartItems.reduce((sum, item) => {
        const variant = getVariantById(item.product, item.variantId)
        return sum + Math.round(variant.pricing.salePrice * item.quantity)
      }, 0),
    [cartItems],
  )

  const selectedAddress = useMemo(
    () => addresses.find((a) => a.id === selectedAddressId) ?? addresses[0],
    [addresses, selectedAddressId],
  )

  const placeOrder = useCallback(
    async (params: Omit<PlaceOrderPayload, 'items'>): Promise<Order> => {
      const items = cartItems.map((item) => ({
        productId: item.product.id,
        variantId: item.variantId,
        quantity: item.quantity,
      }))

      try {
        const result = await placeOrderMutation.mutateAsync({
          ...params,
          items,
        })
        clearLocalCart()
        toast.success('سفارش شما با موفقیت ثبت شد', {
          description: `شماره سفارش: ${result.order.orderNumber}`,
        })
        return result.order
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) {
          clearAuthenticatedCaches(queryClient)
        }
        throw error
      }
    },
    [cartItems, placeOrderMutation, queryClient],
  )

  const value = useMemo<StoreContextValue>(
    () => ({
      authUser,
      isAuthenticated,
      isAuthLoading,
      openAuthModal,
      closeAuthModal,
      verifyServerSession,
      isVerifyingSession: verifySessionMutation.isPending,
      logout,
      isLoggingOut: logoutMutation.isPending,
      cartItems,
      cartCount,
      cartSubtotal,
      activeProductSheet,
      openProductSheet,
      closeProductSheet,
      addToCart,
      updateCartQuantity,
      setCartQuantity,
      removeFromCart,
      clearCart,
      addresses,
      selectedAddressId,
      selectedAddress,
      setSelectedAddressId,
      addAddress,
      updateAddress,
      deleteAddress,
      wishlistIds,
      toggleWishlist,
      stockAlertIds,
      toggleStockAlert,
      profile,
      updateProfile,
      orders,
      placeOrder,
      isPlacingOrder: placeOrderMutation.isPending,
    }),
    [
      authUser,
      isAuthenticated,
      isAuthLoading,
      openAuthModal,
      closeAuthModal,
      verifyServerSession,
      verifySessionMutation.isPending,
      logout,
      logoutMutation.isPending,
      cartItems,
      cartCount,
      cartSubtotal,
      activeProductSheet,
      openProductSheet,
      closeProductSheet,
      addToCart,
      updateCartQuantity,
      setCartQuantity,
      removeFromCart,
      clearCart,
      addresses,
      selectedAddressId,
      selectedAddress,
      setSelectedAddressId,
      addAddress,
      updateAddress,
      deleteAddress,
      wishlistIds,
      toggleWishlist,
      stockAlertIds,
      toggleStockAlert,
      profile,
      updateProfile,
      orders,
      placeOrder,
      placeOrderMutation.isPending,
    ],
  )

  return (
    <I18nProvider locale="fa-IR">
      <Toast.Provider placement="top" maxVisibleToasts={3} />
      <StoreContext.Provider value={value}>
        {children}
        <AuthModal
          isOpen={authModalState.isOpen}
          options={authModalState.options}
          onClose={closeAuthModal}
          onAuthenticated={handleModalAuthenticated}
        />
      </StoreContext.Provider>
    </I18nProvider>
  )
}
