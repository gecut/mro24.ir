"use client";

import { usePathname } from "next/navigation";
import {
  createContext,
  type ReactNode,
  startTransition,
  Suspense,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useSyncExternalStore,
} from "react";
import { isMatching, P } from "ts-pattern";

import { readableApiError } from "@/shared/lib/client";

import type { CartData, CartItemId, CartStatus, CartVariantId } from "./_state.types";

import {
  type CartAddItemInput,
  type CartMutations,
  type CartOutcome,
  createCartMutations,
} from "./_mutations.service";
import { useCartServerSync } from "./_server-sync.feature.client";
import {
  type CartAction,
  cartItemCount,
  cartPendingVariantIds,
  cartQuantityOf,
  cartReducer,
  initialCartState,
  visibleCart,
} from "./_state.service";

type CartContextValue = {
  addItem: (input: CartAddItemInput) => Promise<CartOutcome>;
  cart: CartData | null;
  error: string | null;
  flushPendingUpdates: () => Promise<void>;
  isEmpty: boolean;
  isLoading: boolean;
  itemCount: number;
  pendingItemIds: Set<CartVariantId>;
  /** The count that the visitor asked for last, also before the shop confirmed it; 0 outside the cart. */
  quantityOf: (variantId: CartVariantId) => number;
  refreshCart: () => Promise<void>;
  removeItem: (
    itemId: CartItemId,
    variantId?: CartVariantId,
  ) => Promise<CartOutcome>;
  status: CartStatus;
  updateQuantity: (
    variantId: CartVariantId,
    nextQuantity: number,
    itemId?: CartItemId,
  ) => Promise<CartOutcome>;
};

/** What ends the wait for the first cart of a page. */
const isFirstAnswer = isMatching({ type: P.union("hydrated", "replaced", "load-failed") });

const CartContext = createContext<CartContextValue | null>(null);
/** What the cart module alone gives to the provider: the cart that a server read. */
const CartSeederContext = createContext<((cart: CartData | null) => void) | null>(null);

export type CartProviderProps = {
  children: ReactNode;
};

/**
 * Loads the cart once the page is alive, on every page but the cart, which brings it along (`useCartSeed`). It stands in a
 * boundary of its own, because `usePathname()` suspends in the shell of an unknown address.
 */
function FirstLoad({ load }: { load: () => void }) {
  const pathname = usePathname() as string | null;
  const isWanted = pathname !== null && pathname !== "/cart";

  useEffect(() => {
    if (isWanted) load();
  }, [isWanted, load]);

  return null;
}

/**
 * Holds the cart. The browser loads it, so that no page has to wait for a visitor's cookie and every public page can be
 * stored complete. The cart page alone seeds it from the server (`useCartSeed`).
 */
export function CartProvider({ children }: CartProviderProps) {
  const [state, dispatch] = useReducer(cartReducer, initialCartState);
  // Mirrors the reducer state synchronously, so two clicks in one frame read each other's quantity.
  const stateRef = useRef(state);
  // The newest cart the API returned; `sendLine` reads line ids from it, ahead of the reducer.
  const serverCartRef = useRef<CartData | null>(null);
  const sequenceRef = useRef(0);

  const apply = useCallback((action: CartAction) => {
    const previous = stateRef.current;
    stateRef.current = cartReducer(previous, action);
    // The reducer ignores a late seed; the server-cart reference must ignore it too.
    if (
      action.type === "replaced" ||
      (action.type === "hydrated" && stateRef.current !== previous)
    ) {
      serverCartRef.current = action.cart;
    }
    // The first cart can arrive while the page still hydrates. An urgent change of this context would then hydrate all of
    // it in one long task; a transition lets React yield in between.
    if (previous.status === "idle" && isFirstAnswer(action)) startTransition(() => dispatch(action));
    else dispatch(action);
  }, []);

  const { ensureReady, lineQueue, loadFirst, refreshCart, seed } = useCartServerSync({
    apply,
    serverCartRef,
    stateRef,
  });

  const mutationsRef = useRef<CartMutations | null>(null);
  // Created on the first mutation, like the line queue: every dependency reads refs or stable callbacks.
  const mutations = useCallback(() => {
    mutationsRef.current ??= createCartMutations({
      apply,
      ensureReady,
      lineQueue,
      nextSequence: () => (sequenceRef.current += 1),
      readableError: readableApiError,
      readState: () => stateRef.current,
    });

    return mutationsRef.current;
  }, [apply, ensureReady, lineQueue]);

  const addItem = useCallback((input: CartAddItemInput) => mutations().addItem(input), [mutations]);

  const updateQuantity = useCallback(
    (variantId: CartVariantId, nextQuantity: number) =>
      mutations().updateQuantity(variantId, nextQuantity),
    [mutations],
  );

  const removeItem = useCallback(
    (itemId: CartItemId, variantId?: CartVariantId) =>
      mutations().removeItem(itemId, variantId),
    [mutations],
  );

  const flushPendingUpdates = useCallback(() => mutations().settled(), [mutations]);

  const cart = useMemo(() => visibleCart(state), [state]);
  const itemCount = useMemo(() => cartItemCount(state), [state]);
  const quantityOf = useCallback((variantId: CartVariantId) => cartQuantityOf(state, variantId), [state]);
  // The reducer's pending requests are the one source.
  const pendingItemIds = useMemo(() => new Set<CartVariantId>(cartPendingVariantIds(state)), [state]);

  const value = useMemo<CartContextValue>(
    () => ({
      addItem,
      cart,
      error: state.error,
      flushPendingUpdates,
      isEmpty: !cart || cart.items.length === 0,
      isLoading: state.status === "idle",
      itemCount,
      pendingItemIds,
      quantityOf,
      refreshCart,
      removeItem,
      status: state.status,
      updateQuantity,
    }),
    [
      addItem,
      cart,
      flushPendingUpdates,
      itemCount,
      pendingItemIds,
      quantityOf,
      refreshCart,
      removeItem,
      state.error,
      state.status,
      updateQuantity,
    ],
  );

  return (
    <CartSeederContext.Provider value={seed}>
      <CartContext.Provider value={value}>
        <Suspense fallback={null}>
          <FirstLoad load={loadFirst} />
        </Suspense>
        {children}
      </CartContext.Provider>
    </CartSeederContext.Provider>
  );
}

/** The cart as every server render knows it: not loaded yet. */
const serverCartView = {
  cart: null,
  error: null,
  isEmpty: true,
  isLoading: true,
  itemCount: 0,
  pendingItemIds: new Set(),
  quantityOf: () => 0,
  status: "idle",
} satisfies Partial<CartContextValue>;
const neverChanges = () => () => {};

/**
 * The cart and its commands. A page comes alive part by part, and the cart may be loaded before the last part. React then
 * compares that part with the HTML of the server, so its first render sees the cart of the server, and the next one the
 * loaded cart.
 */
export function useCart(): CartContextValue {
  const context = useContext(CartContext);
  const isAlive = useSyncExternalStore(neverChanges, () => true, () => false);

  if (!context) {
    throw new Error("useCart must be used within a CartProvider");
  }

  return useMemo(() => (isAlive ? context : { ...context, ...serverCartView }), [context, isAlive]);
}

/** For `useCartSeed` only: hands the server-loaded cart to the provider. */
export function useCartSeeder(): (cart: CartData | null) => void {
  const seed = useContext(CartSeederContext);

  if (!seed) {
    throw new Error("useCartSeeder must be used within a CartProvider");
  }

  return seed;
}
