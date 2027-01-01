"use client";

import { useRef, useState } from "react";
import { match } from "ts-pattern";

import { recipientNameOf, type Tell } from "@/shared/lib";
import { browserApi, checkSession, useAccountGate } from "@/shared/lib/client";

import type { CheckoutStep } from "./_draft.service";

/** The two ways on, each with its reasons for a sign-in and what is still missing for it. */
type StepTexts = { expired: string; guest: string; noName: string; signedIn: { description: string; title: string } };

const toPaymentStep: StepTexts = {
  expired: "نشست کاربری شما منقضی شده است. برای ورود به مرحله پرداخت لطفاً دوباره وارد شوید.",
  guest: "برای ورود به مرحله پرداخت و ثبت سفارش، لطفاً وارد حساب کاربری خود شوید.",
  noName: "لطفاً نام و نام خانوادگی تحویل‌گیرنده را وارد کنید.",
  signedIn: { description: "اکنون می‌توانید پرداخت و ثبت سفارش را تکمیل کنید.", title: "ورود تایید شد" },
};
const toGateway: StepTexts = {
  expired: "اعتبار نشست شما منقضی شده است. پس از ورود مجدد، دقیقاً در همین مرحله پرداخت ادامه می‌دهید.",
  guest: "برای نهایی‌کردن پرداخت و ثبت سفارش باید وارد حساب کاربری خود شوید.",
  noName: "لطفاً پیش از پرداخت، نام تحویل‌گیرنده را تکمیل کنید.",
  signedIn: { description: "اکنون روی «پرداخت و ثبت سفارش» کلیک کنید.", title: "نشست کاربری تمدید شد" },
};

export type CheckoutStepsOptions = {
  /** The name of the member; null for a member who gave none yet. */
  memberName: null | string;
  tell: Tell;
};

/** The two steps of the checkout and what each one asks for: a good session and the name of the receiver. */
export function useCheckoutSteps({ memberName, tell }: CheckoutStepsOptions) {
  const openAccountGate = useAccountGate();
  const [step, setStep] = useState<CheckoutStep>("details");
  const [knownName, setKnownName] = useState(memberName);
  const [nameInput, setNameInput] = useState("");
  const [isChecking, setChecking] = useState(false);
  // Knows of a press before the next render, so a double press asks once.
  const isBusy = useRef(false);

  async function isMember(texts: StepTexts): Promise<boolean> {
    const askToSignIn = (reason: string) => {
      openAccountGate({
        onSignedIn: () => {
          setStep("payment");
          tell({ ...texts.signedIn, tone: "success" });
        },
        reason,
      });

      return false;
    };

    return match(await checkSession())
      .with("member", () => true)
      .with("guest", () => askToSignIn(texts.guest))
      .with("expired", () => askToSignIn(texts.expired))
      .with("unknown", () => {
        tell({ title: "ارتباط با سرویس فروشگاه برقرار نشد.", tone: "danger" });

        return false;
      })
      .exhaustive();
  }

  async function hasName(texts: StepTexts): Promise<boolean> {
    if (knownName !== null) return true;
    const name = recipientNameOf(nameInput);

    if (name === null) {
      tell({ title: texts.noName, tone: "warning" });

      return false;
    }
    try {
      setKnownName((await browserApi.customers.updateProfile(name)).fullName);

      return true;
    } catch {
      // The API client logged the failure.
      tell({ title: "ذخیره نام تحویل‌گیرنده ناموفق بود.", tone: "danger" });

      return false;
    }
  }

  /** Runs one press at a time; the choices rest meanwhile. */
  async function once(press: () => Promise<void>) {
    if (isBusy.current) return;
    isBusy.current = true;
    setChecking(true);
    try {
      await press();
    } finally {
      isBusy.current = false;
      setChecking(false);
    }
  }

  return {
    edit: () => {
      if (!isBusy.current) setStep("details");
    },
    /** As `isChecking`, but true from the press on, before the page is drawn again. */
    isBusy: () => isBusy.current,
    /** A press to go on is being checked. */
    isChecking,
    /** Goes to the payment step when nothing is missing; `missing` names what is. */
    proceed: (missing: () => null | string) => once(async () => {
      if (!(await isMember(toPaymentStep)) || !(await hasName(toPaymentStep))) return;
      const title = missing();

      if (title === null) setStep("payment");
      else tell({ title, tone: "warning" });
    }),
    recipient: {
      /** The name in the profile; null asks for one. */
      name: knownName,
      input: nameInput,
      setInput: setNameInput,
    },
    /** True when the order can be paid now; what is missing leads back to the details. */
    async readyToPay(missing: () => null | string): Promise<boolean> {
      let isReady = false;

      await once(async () => {
        if (!(await isMember(toGateway))) return;
        if (!(await hasName(toGateway))) {
          setStep("details");

          return;
        }
        const title = missing();

        isReady = title === null;
        if (title === null) return;
        setStep("details");
        tell({ title, tone: "warning" });
      });

      return isReady;
    },
    restore: (draft: { recipientName: string; step: CheckoutStep }) => {
      setNameInput(draft.recipientName);
      setStep(draft.step);
    },
    step,
  };
}
