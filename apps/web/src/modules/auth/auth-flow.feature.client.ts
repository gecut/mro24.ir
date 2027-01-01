"use client";

import type { SkippedCartItem } from "@repo/contracts/cms";

import { type RefObject, useEffect, useReducer, useRef, useState } from "react";

import { announceSignedIn, formatNumber, type Tell } from "@/shared/lib";
import { browserApi } from "@/shared/lib/client";
import { MOBILE_ERROR_MESSAGES_FA, validateIranMobile } from "@nexload-sdk/persian/mobile";

import { authFlowReducer, type AuthStep, firstAuthFlowState } from "./_flow-state.util";
import { passwordError } from "./_password-error.util";
import { type SentCodes, useSentCode } from "./_sent-code.feature.client";
import { countdown, groupedPhone } from "./_sign-in-display.util";
import { codeRequestRefusal, isCodeRefusal, isProofRefusal, signInRefusal } from "./_sign-in-refusal.util";
import { sanitizeOtpCode } from "./otp-code.util";
import { OTP_LENGTH } from "./otp-length.constants";
import { sanitizePhoneNumber } from "./phone-number.util";

/** The codes that were sent, by what they are for. */
export type AuthCodes = { login: SentCodes; reset: SentCodes };

export const newAuthCodes = (): AuthCodes => ({ login: new Map(), reset: new Map() });

export type AuthFlowOptions = {
  /** Keeps the codes for a sign-in that can be closed and opened again. */
  codesRef?: RefObject<AuthCodes>;
  /** The visitor is signed in and at the end of the flow. */
  onSignedIn: () => void;
  tell: Tell;
};

/** What the shop answers to a code, a password or a new password. */
type SignedIn = { firstPasswordToken?: string; isNewCustomer?: boolean; skippedCartItems?: SkippedCartItem[] };

/**
 * The one sign-in of the storefront: phone, then a code or a password, a forgotten password, and an optional password for a
 * new account, which the code of the sign-in proves. The page and the modal show the same flow. A member is announced as
 * soon as the shop knows them, so the header and the cart follow while a new customer still thinks about a password.
 */
export function useAuthFlow({ codesRef, onSignedIn, tell }: AuthFlowOptions) {
  const [state, dispatch] = useReducer(authFlowReducer, firstAuthFlowState);
  const [pending, setPending] = useState<"checking" | "sending" | null>(null);
  const isBusyRef = useRef(false);
  const isClosedRef = useRef(false);
  const ownCodesRef = useRef<AuthCodes>(newAuthCodes());
  const keptRef = codesRef ?? ownCodesRef;
  /** Proves the first password of a new customer, who gave a code a moment ago. */
  const firstPasswordTokenRef = useRef<null | string>(null);
  const loginCode = useSentCode((to) => browserApi.auth.requestOtp({ phone: to }), () => keptRef.current.login);
  const resetCode = useSentCode((to) => browserApi.auth.requestPasswordReset({ phone: to }), () => keptRef.current.reset);
  // The shop finds this code by the session, so it has no token.
  const identityCode = useSentCode(async () => {
    await browserApi.auth.requestIdentityCode({});

    return { challengeToken: "" };
  });

  useEffect(() => {
    isClosedRef.current = false;

    return () => {
      isClosedRef.current = true;
    };
  }, []);

  const { newPassword, otp, password, phone, step } = state;
  const goTo = (next: AuthStep) => dispatch({ step: next, type: "step" });
  const refuseField = (message: string) => dispatch({ message, type: "field-error" });
  const codeOf = { otp: loginCode, "reset-otp": resetCode, "set-password-otp": identityCode };
  const sentCode = step === "otp" || step === "reset-otp" || step === "set-password-otp" ? codeOf[step] : null;

  /** One call at a time. A `true` answer keeps the form busy, because the visitor is about to leave it. */
  async function run(kind: "checking" | "sending", call: () => Promise<boolean>) {
    if (isBusyRef.current) return;
    isBusyRef.current = true;
    setPending(kind);
    const isLeaving = await call();

    if (isLeaving) return;
    isBusyRef.current = false;
    setPending(null);
  }

  function tellSkippedCart(items: SkippedCartItem[] | undefined) {
    if (!items || items.length === 0) return;
    tell({
      description: items.map((item) => item.title).join("، "),
      title: "برخی کالاهای سبد قبلی شما موجود نبود و به سبد اضافه نشد.",
      tone: "warning",
    });
  }

  /** The shop knows the visitor. True when the flow is over. */
  function welcome({ firstPasswordToken, isNewCustomer = false, skippedCartItems }: SignedIn, title: string): boolean {
    announceSignedIn();
    tellSkippedCart(skippedCartItems);
    // Nobody can choose a password in a form that was closed meanwhile.
    if (isNewCustomer && !isClosedRef.current) {
      tell({
        description: "در صورت تمایل می‌توانید رمز عبور تعیین کنید یا ادامه دهید.",
        title: "حساب کاربری شما ساخته شد",
        tone: "success",
      });
      firstPasswordTokenRef.current = firstPasswordToken ?? null;
      goTo("set-password");

      return false;
    }
    tell({ title, tone: "success" });
    onSignedIn();

    return true;
  }

  function sendCode(to: "otp" | "reset-otp" | "set-password-otp", isAgain = false) {
    return run("sending", () => askForCode(to, isAgain));
  }

  async function askForCode(to: "otp" | "reset-otp" | "set-password-otp", isAgain: boolean): Promise<false> {
    dispatch({ message: null, type: "general-error" });
    try {
      await codeOf[to].ask(phone);
      goTo(to);
      tell({
        description: `کد ${formatNumber(OTP_LENGTH)} رقمی به شماره ${groupedPhone(phone)} ارسال شد.`,
        title: isAgain ? "کد تایید مجدداً ارسال شد" : "کد تایید ارسال شد",
        tone: "info",
      });
    } catch (error) {
      dispatch({ message: codeRequestRefusal(error), type: "general-error" });
    }

    return false;
  }

  /** The phone number as the shop wants it, or `false` with the reason under the field. */
  function hasPhone(message?: string): boolean {
    const mobile = validateIranMobile(phone);

    if (!mobile.ok) refuseField(message ?? MOBILE_ERROR_MESSAGES_FA[mobile.reason]);

    return mobile.ok;
  }

  function refuseOtp(title: string, description: string) {
    dispatch({ type: "otp-refused" });
    tell({ description, title, tone: "danger" });
  }

  function login(code: string) {
    return run("checking", async () => {
      try {
        const answer = await browserApi.auth.verifyOtp({ challengeToken: loginCode.tokenFor(phone) ?? "", code, phone });

        loginCode.forget(phone);

        return welcome(answer, "ورود با موفقیت انجام شد");
      } catch (error) {
        refuseOtp("کد تایید اشتباه است", signInRefusal(error, "code"));

        return false;
      }
    });
  }

  function passwordSaved(): true {
    tell({ title: "رمز عبور شما ذخیره شد", tone: "success" });
    onSignedIn();

    return true;
  }

  /** The code of the sign-in is proof enough. Only when it is too old by now, the shop asks for another one. */
  function saveFirstPassword() {
    const firstPasswordToken = firstPasswordTokenRef.current;

    if (firstPasswordToken === null) {
      void sendCode("set-password-otp");

      return;
    }
    void run("checking", async () => {
      try {
        await browserApi.auth.setFirstPassword({ firstPasswordToken, newPassword });

        return passwordSaved();
      } catch (error) {
        if (!isProofRefusal(error)) {
          dispatch({ message: signInRefusal(error, "code"), type: "general-error" });

          return false;
        }
        firstPasswordTokenRef.current = null;

        return askForCode("set-password-otp", false);
      }
    });
  }

  function savePassword(code: string) {
    return run("checking", async () => {
      try {
        await browserApi.auth.changePassword({ newPassword, proof: { code, kind: "code" } });

        return passwordSaved();
      } catch (error) {
        refuseOtp("رمز عبور ذخیره نشد", signInRefusal(error, "code"));

        return false;
      }
    });
  }

  /** Uses a whole code for what the step is about. */
  function submitCode(code: string) {
    if (isBusyRef.current) return;
    if (code.length < OTP_LENGTH) {
      refuseOtp("کد تایید ناقص است", `لطفاً کد ${step === "reset-otp" ? "بازیابی" : "تایید"} ${formatNumber(OTP_LENGTH)} رقمی را به‌طور کامل وارد کنید.`);
    } else if (step === "otp") void login(code);
    else if (step === "set-password-otp") void savePassword(code);
    // The shop takes this code together with the new password.
    else goTo("reset-password");
  }

  /** False, with the reason under the fields, when the two fields hold no new password. */
  function hasNewPassword(differs: string): boolean {
    const message = passwordError(newPassword) ?? (newPassword === state.confirmPassword ? null : differs);

    if (message) refuseField(message);

    return message === null;
  }

  function resetPassword() {
    if (!hasNewPassword("تکرار رمز عبور با رمز عبور جدید یکسان نیست.")) return;
    void run("checking", async () => {
      try {
        const answer = await browserApi.auth.resetPassword({
          challengeToken: resetCode.tokenFor(phone) ?? "",
          code: otp,
          password: newPassword,
          phone,
        });

        resetCode.forget(phone);

        return welcome(answer, "رمز عبور با موفقیت تغییر یافت و وارد شدید");
      } catch (error) {
        if (!isCodeRefusal(error)) {
          dispatch({ message: signInRefusal(error, "code"), type: "general-error" });

          return false;
        }
        goTo("reset-otp");
        refuseOtp("کد بازیابی اشتباه است", signInRefusal(error, "code"));

        return false;
      }
    });
  }

  return {
    changeConfirmPassword: (value: string) => dispatch({ field: "confirmPassword", type: "typed", value }),
    changeNewPassword: (value: string) => dispatch({ field: "newPassword", type: "typed", value }),
    /** Reads the digits of any keyboard. The last one sends the code by itself. */
    changeOtp(typed: string) {
      const code = sanitizeOtpCode(typed).slice(0, OTP_LENGTH);

      if (isBusyRef.current) return;
      dispatch({ field: "otp", type: "typed", value: code });
      if (code.length === OTP_LENGTH) submitCode(code);
    },
    changePassword: (value: string) => dispatch({ field: "password", type: "typed", value }),
    /** Reads the digits of any keyboard, with or without the code of the country. */
    changePhone(typed: string) {
      const digits = sanitizePhoneNumber(typed);

      if (!isBusyRef.current) dispatch({ field: "phone", type: "typed", value: /^9\d{9}$/u.test(digits) ? `0${digits}` : digits });
    },
    confirmPassword: state.confirmPassword,
    editPhone: () => goTo("phone"),
    fieldError: state.fieldError,
    forgetPassword: () => sendCode("reset-otp"),
    generalError: state.generalError,
    isOtpInvalid: state.isOtpInvalid,
    newPassword,
    otp,
    password,
    /** `sending`: a code is asked for. `checking`: the shop checks a code or a password. */
    pending,
    /** The number as the visitor reads it. */
    phone: groupedPhone(phone),
    resendCode() {
      if (step === "otp" || step === "reset-otp" || step === "set-password-otp") void sendCode(step, true);
    },
    /** The time until another code may be asked for, or `null` when it may be asked for now. */
    resendIn: sentCode && sentCode.secondsLeft > 0 ? countdown(sentCode.secondsLeft) : null,
    /** A new customer goes on without a password. */
    skipPassword() {
      if (!isBusyRef.current) onSignedIn();
    },
    step,
    submitNewPassword() {
      if (step === "reset-password") resetPassword();
      else if (hasNewPassword("تکرار رمز عبور با رمز عبور یکسان نیست.")) saveFirstPassword();
    },
    submitOtp: () => submitCode(otp),
    submitPassword() {
      if (!password.trim()) {
        refuseField("لطفاً رمز عبور خود را وارد کنید.");

        return;
      }
      void run("checking", async () => {
        try {
          return welcome(await browserApi.auth.loginWithPassword({ password, phone }), "ورود با موفقیت انجام شد");
        } catch (error) {
          dispatch({ message: signInRefusal(error, "password"), type: "general-error" });

          return false;
        }
      });
    },
    submitPhone() {
      if (hasPhone()) void sendCode("otp");
    },
    /** From the phone it needs a whole number; from a code the number is there. */
    choosePassword() {
      if (step !== "phone" || hasPhone("ابتدا شماره موبایل معتبر وارد کنید.")) goTo("password");
    },
  };
}

export type AuthFlow = ReturnType<typeof useAuthFlow>;
