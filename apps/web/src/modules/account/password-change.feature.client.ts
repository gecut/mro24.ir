"use client";

import { useState } from "react";

import { OTP_LENGTH, sanitizeOtpCode } from "@/modules/auth/features";
import { announceSessionRenewed, type Tell } from "@/shared/lib";
import { browserApi } from "@/shared/lib/client";

import type { IdentityCode } from "./_identity-code.feature.client";

import { currentPasswordError, identityCodeError, newPasswordError, refusedChange } from "./_change.util";
import { useSingleRun } from "./_single-run.feature.client";

export type PasswordChangeOptions = {
  hasPassword: boolean;
  identity: IdentityCode;
  tell: Tell;
};

/** Changes the password with the old one, or sets the first one of a member who signs in with codes, with one more code. */
export function useAccountPasswordChange({ hasPassword: initiallyHas, identity, tell }: PasswordChangeOptions) {
  const [hasPassword, setHasPassword] = useState(initiallyHas);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [isCodeAsked, setCodeAsked] = useState(false);
  const [code, setCode] = useState("");
  const [codeError, setCodeError] = useState<null | string>(null);
  const { isPending, run } = useSingleRun();

  function finish() {
    setHasPassword(true);
    setCurrentPassword("");
    setNewPassword("");
    setCode("");
    setCodeAsked(false);
    // The session goes on with a new cookie: the header, the server tree and the other member data load again with it.
    announceSessionRenewed();
    tell({ title: "رمز عبور حساب کاربری ذخیره شد", tone: "success" });
  }

  const sendCode = () => run(async () => {
    await identity.send();
    setCode("");
    setCodeError(null);
    setCodeAsked(true);
  }, (error) => tell({ description: identityCodeError(error), title: "ارسال کد ناموفق بود", tone: "danger" }));

  async function save() {
    const wrong = newPasswordError(newPassword) ?? (hasPassword ? currentPasswordError(currentPassword) : null);

    if (wrong) {
      tell({ title: wrong, tone: "warning" });

      return;
    }
    if (!hasPassword) {
      await sendCode();

      return;
    }
    await run(async () => {
      await browserApi.auth.changePassword({ newPassword, proof: { kind: "password", password: currentPassword } });
      finish();
    }, (error) => tell({ description: refusedChange(error, "password").text, title: "ذخیره رمز عبور ناموفق بود", tone: "danger" }));
  }

  async function submitCode(typed = code) {
    if (typed.length !== OTP_LENGTH) return;
    setCodeError(null);
    await run(async () => {
      await browserApi.auth.changePassword({ newPassword, proof: { code: typed, kind: "code" } });
      identity.forget();
      finish();
    }, (error) => {
      setCode("");
      setCodeError(refusedChange(error, "code").text);
    });
  }

  return {
    /** The code that the first password needs, in its own sheet. */
    codeStep: {
      close: () => setCodeAsked(false),
      code,
      error: codeError,
      isOpen: isCodeAsked,
      resend: sendCode,
      secondsLeft: identity.secondsLeft,
      submit: () => submitCode(),
      /** Reads the digits of any keyboard. A complete code sends itself. */
      type(typed: string) {
        const next = sanitizeOtpCode(typed);

        setCode(next);
        void submitCode(next);
      },
    },
    currentPassword,
    hasPassword,
    isPending,
    newPassword,
    save,
    setCurrentPassword,
    setNewPassword,
  };
}

export type PasswordChange = ReturnType<typeof useAccountPasswordChange>;
