"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { match } from "ts-pattern";

import type { Tell } from "@/shared/lib";

import { checkSession, useAccountGate } from "@/shared/lib/client";

import type { CartOutcome } from "./_mutations.service";
import type { CartItemData, CartStatus } from "./_state.types";

import { cartAmounts } from "./_savings.util";
import { useCart } from "./cart.provider.client";

export type CartPageOptions = {
  /** The visitor has no cart cookie, so the empty cart is known before any script runs. */
  isEmpty: boolean;
  /** Says what a change did. */
  tell: Tell;
};

export type CartView = "empty" | "error" | "items" | "loading";

export type CartLine = ReturnType<typeof useCartPage>["lines"][number];

/** A cart that never loaded is an error and not an empty cart. */
function cartView(status: CartStatus, lineCount: number, isKnownEmpty: boolean): CartView {
  return match(status)
    .returnType<CartView>()
    .with("idle", () => (isKnownEmpty ? "empty" : "loading"))
    .with("error", () => "error")
    .with("ready", () => (lineCount === 0 ? "empty" : "items"))
    .exhaustive();
}

/** The cart page: the lines, what they cost and the way to the checkout. */
export function useCartPage({ isEmpty, tell }: CartPageOptions) {
  const { cart, flushPendingUpdates, refreshCart, removeItem, status, updateQuantity } = useCart();
  const router = useRouter();
  const openAccountGate = useAccountGate();
  const [isChecking, setChecking] = useState(false);
  // Knows of a press before the next render, so a double press asks once.
  const isBusy = useRef(false);

  async function change(asked: Promise<CartOutcome>, isRemoval: boolean) {
    const outcome = await asked;

    if (!outcome.ok) {
      if (outcome.message !== null) tell({ title: outcome.message, tone: "danger" });
    } else if (isRemoval) tell({ title: "کالا از سبد خرید حذف شد", tone: "info" });
  }

  const lineOf = (item: CartItemData) => ({
    item,
    remove: () => void change(removeItem(item.id, item.variant.id), true),
    /** 0 takes the product out. */
    setQuantity: (next: number) => void change(updateQuantity(item.variant.id, next, item.id), next <= 0),
  });

  async function goToCheckout() {
    await flushPendingUpdates();
    router.push("/checkout");
  }

  /** Goes on to the checkout; a visitor without a good session signs in first. */
  async function confirm() {
    if (isBusy.current) return;
    isBusy.current = true;
    setChecking(true);
    const askToSignIn = (reason: string) => openAccountGate({ onSignedIn: () => void goToCheckout(), reason });

    await match(await checkSession())
      // The checkout asks for the session itself, so a lost answer closes no way here.
      .with("member", "unknown", goToCheckout)
      .with("guest", () => askToSignIn("برای انتخاب آدرس تحویل و ثبت سفارش، لطفاً وارد حساب کاربری خود شوید."))
      .with("expired", () => askToSignIn("نشست کاربری شما منقضی شده است. برای انتخاب آدرس و ادامه خرید دوباره وارد شوید."))
      .exhaustive();
    isBusy.current = false;
    setChecking(false);
  }

  return {
    amounts: cartAmounts(cart ?? { items: [], subtotal: 0 }),
    confirm,
    /** The shop is asked about the session. */
    isChecking,
    lines: (cart?.items ?? []).map(lineOf),
    reload: refreshCart,
    view: cartView(status, cart?.items.length ?? 0, isEmpty),
  };
}
