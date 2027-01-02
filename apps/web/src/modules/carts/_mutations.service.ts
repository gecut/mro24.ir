import { ORPCError } from "@orpc/client";

import type { CartData, CartItemId, CartVariantId } from "./_state.types";
import type { CartLineQueue } from "./_sync.service";

import { type CartAction, cartQuantityOf, type CartState } from "./_state.service";

/** What a cart mutation answers once the cart is confirmed or rolled back. */
export type CartOutcome = { message: null | string; ok: false } | { ok: true };

export type CartAddItemInput = {
  product?: CartData["items"][number]["product"];
  productTitle?: string;
  /** The number of units to add to the current quantity. */
  quantity: number;
  variantId: CartVariantId;
  variantTitle?: string;
};

export type CartMutationDeps = {
  apply: (action: CartAction) => void;
  /** Loads the cart when it is not ready yet or outdated; `false` when that load failed. */
  ensureReady: () => Promise<boolean>;
  lineQueue: () => CartLineQueue;
  nextSequence: () => number;
  readableError: (error: unknown) => string;
  readState: () => CartState;
};

/** A change that a sign-out dropped from the queue: there is nothing to tell. */
const FORGOTTEN: CartOutcome = { message: null, ok: false };

/** For a press that still waited for the cart: the session ended by itself, or by a sign-out in another tab. */
const SIGNED_OUT: CartOutcome = { message: "از حساب خود خارج شده‌اید. دوباره تلاش کنید.", ok: false };

const NOT_AVAILABLE = "این تعداد از این مدل موجود نیست.";

/** The API answers a line that cannot be sold in this quantity with the general text of a conflict; here the reason is known. */
function isStockRefusal(error: unknown): boolean {
  return error instanceof ORPCError && error.defined && error.code === "CONFLICT";
}

/** The provider's cart mutations: each one applies its actions and answers a `CartOutcome`, never a rejection. */
export function createCartMutations(deps: CartMutationDeps) {
  const ok: CartOutcome = { ok: true };
  const running = new Set<Promise<CartOutcome>>();

  /** Notes a change from its first moment, when it may still wait for the cart and is not in the queue yet. */
  function track(change: Promise<CartOutcome>): Promise<CartOutcome> {
    running.add(change);

    return change.finally(() => running.delete(change));
  }

  /** Waits for the cart; answers the outcome of a change that must not be sent, else `null`. */
  async function stopBeforeSending(): Promise<CartOutcome | null> {
    const isForgotten = deps.lineQueue().watchForgetting();
    const isReady = await deps.ensureReady();

    if (isForgotten()) return SIGNED_OUT;

    return isReady ? null : { message: deps.readState().error ?? deps.readableError(null), ok: false };
  }

  async function setLine(
    variantId: CartVariantId,
    quantity: number,
  ): Promise<CartOutcome> {
    const sequence = deps.nextSequence();
    const target = Math.max(0, quantity);
    deps.apply({
      quantity: target,
      sequence,
      type: "quantity-requested",
      variantId,
    });

    try {
      const result = await deps
        .lineQueue()
        .enqueue(variantId, target, sequence);

      if (result === null) return FORGOTTEN;
      deps.apply({
        cart: result.cart,
        sequence: result.sequence,
        type: "server-confirmed",
        variantId,
      });

      return ok;
    } catch (error) {
      const message = isStockRefusal(error) ? NOT_AVAILABLE : deps.readableError(error);
      deps.apply({ message, sequence, type: "request-failed", variantId });

      return { message, ok: false };
    }
  }

  async function addItem(input: CartAddItemInput): Promise<CartOutcome> {
    const stopped = await stopBeforeSending();

    if (stopped) return stopped;

    return setLine(
      input.variantId,
      cartQuantityOf(deps.readState(), input.variantId) + input.quantity,
    );
  }

  async function removeItem(
    itemId: CartItemId,
    variantId?: CartVariantId,
  ): Promise<CartOutcome> {
    const resolvedVariantId =
      variantId ??
      deps.readState().cart?.items.find((item) => item.id === itemId)?.variant
        .id;

    // The line is gone already, so there is nothing to remove.
    if (resolvedVariantId === undefined) return ok;
    // A sign-in or another tab may have given the line a new id.
    const stopped = await stopBeforeSending();

    return stopped ?? setLine(resolvedVariantId, 0);
  }

  async function updateQuantity(
    variantId: CartVariantId,
    nextQuantity: number,
  ): Promise<CartOutcome> {
    // The number comes from the cart on the page, so a newer cart cannot correct it. Waiting for one would only hide
    // the press, and the next press would count from the old number.
    const stopped = deps.readState().status === "ready" ? null : await stopBeforeSending();

    return stopped ?? setLine(variantId, nextQuantity);
  }

  return {
    addItem: (input: CartAddItemInput) => track(addItem(input)),
    removeItem: (itemId: CartItemId, variantId?: CartVariantId) => track(removeItem(itemId, variantId)),
    /** Resolves when every change that was asked for has settled; it never rejects. */
    async settled(): Promise<void> {
      while (running.size > 0) await Promise.all(running);
      await deps.lineQueue().drain();
    },
    updateQuantity: (variantId: CartVariantId, nextQuantity: number) => track(updateQuantity(variantId, nextQuantity)),
  };
}

export type CartMutations = ReturnType<typeof createCartMutations>;
