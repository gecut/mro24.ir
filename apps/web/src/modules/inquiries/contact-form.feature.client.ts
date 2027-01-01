"use client";

import { useState } from "react";

import type { Tell } from "@/shared/lib";

import { BRAND_NAME } from "@/shared/lib";
import { browserApi, readableApiError } from "@/shared/lib/client";
import { MOBILE_ERROR_MESSAGES_FA, normalizeIranMobile, validateIranMobile } from "@nexload-sdk/persian/mobile";

const empty = { fullName: "", message: "", phone: "" };

export type ContactFormValues = typeof empty;

/** Why the message cannot be sent yet, or null. */
function problemOf({ fullName, message, phone }: ContactFormValues): null | string {
  if (fullName === "" || message === "") return "لطفاً نام و متن پیام خود را وارد کنید.";
  // The shop calls this number back: Persian digits, +98 and 9xxxxxxxxx are fine, a digit too many is not.
  const mobile = validateIranMobile(phone);

  return mobile.ok ? null : MOBILE_ERROR_MESSAGES_FA[mobile.reason];
}

/** The message of a visitor to the staff of the shop. `tell` says what became of it. */
export function useInquiryContactForm(tell: Tell) {
  const [values, setValues] = useState(empty);
  const [isPending, setPending] = useState(false);
  const [isSent, setSent] = useState(false);

  async function submit() {
    if (isPending) return;
    const written = { fullName: values.fullName.trim(), message: values.message.trim(), phone: values.phone.trim() };
    const problem = problemOf(written);

    if (problem !== null) {
      tell({ title: problem, tone: "warning" });

      return;
    }
    setPending(true);
    try {
      // Every way to write the number reaches the shop as 09xxxxxxxxx.
      await browserApi.inquiries.submitContact({ ...written, phone: normalizeIranMobile(written.phone) ?? written.phone });
      setValues(empty);
      setSent(true);
      tell({
        description: `پشتیبانی ${BRAND_NAME} در سریع‌ترین زمان پاسخ خواهد داد.`,
        title: "پیام شما با موفقیت ارسال شد",
        tone: "success",
      });
    } catch (error) {
      tell({ description: readableApiError(error), title: "ارسال پیام ناموفق بود", tone: "danger" });
    } finally {
      setPending(false);
    }
  }

  return {
    isPending,
    /** A message of this visit has reached the shop. */
    isSent,
    set: (field: keyof ContactFormValues, value: string) => setValues((current) => ({ ...current, [field]: value })),
    submit,
    values,
  };
}
