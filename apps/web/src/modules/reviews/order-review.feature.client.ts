"use client";

import { useState } from "react";

import type { Tell } from "@/shared/lib";

import { browserApi, isSignedOutError, readableApiError, useAccountGate } from "@/shared/lib/client";

import { firstRating, type ReviewRating } from "./_bounds.constants";

export type OrderReviewOptions = {
  /** Opens or closes the form. */
  onOpenChange: (isOpen: boolean) => void;
  /** The shop has the review; staff read it before others do. */
  onSaved: () => void;
  order: { id: number | string; number: string };
  tell: Tell;
};

/** The review of one of the customer's own orders. A session that ended is renewed in between, and the words stay. */
export function useOrderReview({ onOpenChange, onSaved, order, tell }: OrderReviewOptions) {
  const [body, setBody] = useState("");
  const [rating, setRating] = useState<ReviewRating>(firstRating);
  const [isPending, setPending] = useState(false);
  const openAccountGate = useAccountGate();

  async function submit() {
    if (isPending) return;
    if (body.trim() === "") {
      tell({ title: "لطفاً متن نظر خود را بنویسید.", tone: "warning" });

      return;
    }
    setPending(true);
    try {
      await browserApi.reviews.submitForOrder({ body: body.trim(), orderId: order.id, rating });
      setBody("");
      setRating(firstRating);
      onOpenChange(false);
      onSaved();
      tell({ title: "نظر شما برای این سفارش ثبت شد", tone: "success" });
    } catch (error) {
      if (isSignedOutError(error)) {
        onOpenChange(false);
        openAccountGate({
          onSignedIn: () => onOpenChange(true),
          reason: "نشست شما منقضی شده است. برای ثبت نظر دوباره وارد شوید.",
        });
      } else tell({ description: readableApiError(error), title: "ثبت نظر ناموفق بود", tone: "danger" });
    } finally {
      setPending(false);
    }
  }

  return { body, isPending, rating, setBody, setRating, submit };
}
