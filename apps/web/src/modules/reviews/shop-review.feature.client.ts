"use client";

import { useState } from "react";

import type { Notice, Tell } from "@/shared/lib";

import { browserApi, readableApiError } from "@/shared/lib/client";

import { firstRating, type ReviewRating } from "./_bounds.constants";

type ShopReviewDraft = { authorName: string; body: string; city: string; rating: ReviewRating };

const emptyDraft: ShopReviewDraft = { authorName: "", body: "", city: "", rating: firstRating };
const incomplete = "لطفاً نام و متن نظر خود را وارد کنید.";

/** The review of the shop on the home page. Nobody has to sign in, and staff read a review before it is shown. */
export function useShopReview({ tell }: { tell: Tell }) {
  const [draft, setDraft] = useState(emptyDraft);
  const [isPending, setPending] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);

  async function submit() {
    if (isPending) return;
    const { authorName, body, city, rating } = draft;

    if (authorName.trim() === "" || body.trim() === "") {
      setNotice({ text: incomplete, tone: "warning" });
      tell({ title: incomplete, tone: "warning" });

      return;
    }
    setPending(true);
    try {
      await browserApi.reviews.submitForShop({
        authorName: authorName.trim(),
        body: body.trim(),
        rating,
        ...(city.trim() === "" ? {} : { city: city.trim() }),
      });
      setDraft(emptyDraft);
      setNotice({ text: "نظر شما با موفقیت ثبت شد و پس از بررسی نمایش داده می‌شود.", tone: "success" });
      tell({ description: "دیدگاه شما پس از بررسی به فهرست نظرات مشتریان اضافه می‌شود.", title: "نظر شما با موفقیت ثبت شد", tone: "success" });
    } catch (error) {
      const text = readableApiError(error);

      setNotice({ text, tone: "danger" });
      tell({ description: text, title: "ثبت نظر ناموفق بود", tone: "danger" });
    } finally {
      setPending(false);
    }
  }

  return {
    change: (patch: Partial<ShopReviewDraft>) => setDraft((current) => ({ ...current, ...patch })),
    draft,
    isPending,
    /** What the last press of the button led to. */
    notice,
    submit,
  };
}
