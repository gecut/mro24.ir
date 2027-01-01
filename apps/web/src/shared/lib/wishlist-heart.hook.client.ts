"use client";

import { useRef, useState } from "react";

import type { Tell } from "./notice.types";

import { useAccountGate } from "./account-gate.hook.client";
import { readableApiError } from "./api.adapter.client";
import { changeWishlist, useWishlist } from "./wishlist.hook.client";

/**
 * The heart of a product: whether it is on the wishlist, and the press that changes that. The heart shows a press at once
 * and goes back when it failed. A guest is asked to sign in first.
 */
export function useWishlistHeart(productId: number | string, { tell }: { tell: Tell }) {
  const isWished = useWishlist(productId);
  /** What the last press asked for, while the shop has not answered. */
  const [asked, setAsked] = useState<boolean | null>(null);
  /** The last press decides what the heart shows; the answers of earlier ones change nothing. */
  const lastPress = useRef(0);
  const openAccountGate = useAccountGate();

  // After a sign-in the press still means «add», also when the member has the product on the list already.
  async function change(next: boolean) {
    const press = ++lastPress.current;

    setAsked(next);
    try {
      const result = await changeWishlist(productId, next);

      if (result === "signed-out") {
        tell({ description: "برای افزودن محصول به علاقه‌مندی‌ها ابتدا وارد شوید.", title: "ورود به حساب کاربری لازم است", tone: "info" });
        openAccountGate({ onSignedIn: () => void change(true), reason: "برای افزودن محصول به فهرست علاقه‌مندی‌ها، لطفاً وارد حساب کاربری خود شوید." });

        return;
      }
      tell(result === "added"
        ? { title: "به فهرست علاقه‌مندی‌ها اضافه شد", tone: "success" }
        : { title: "از فهرست علاقه‌مندی‌ها حذف شد", tone: "info" });
    } catch (error) {
      tell({ title: readableApiError(error), tone: "danger" });
    } finally {
      if (press === lastPress.current) setAsked(null);
    }
  }

  const isShownWished = asked ?? isWished;

  return { isWished: isShownWished, press: () => change(!isShownWished) };
}
