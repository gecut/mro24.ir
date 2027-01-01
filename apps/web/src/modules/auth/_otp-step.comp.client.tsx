"use client";

import { Form } from "@heroui/react";

import type { AuthStepProps } from "./_step.types";

import { AuthGhostButton } from "./_ghost-button.comp.client";
import { AuthSubmit } from "./_submit.comp.client";
import { OtpInput } from "./otp-input.comp.client";
import { OTP_LENGTH } from "./otp-length.constants";

const submitLabels = { otp: "تایید و ورود", "reset-otp": "تایید کد بازیابی", "set-password-otp": "ذخیره رمز عبور و ادامه" };

export type AuthOtpStepProps = AuthStepProps & { step: keyof typeof submitLabels };

/** The code of an SMS, whatever it is for. */
export function AuthOtpStep({ flow, mode, step }: AuthOtpStepProps) {
  const isBusy = flow.pending !== null;

  return (
    <Form
      className="flex w-full flex-col items-center gap-5"
      onSubmit={(event) => {
        event.preventDefault();
        flow.submitOtp();
      }}
      validationBehavior="aria"
    >
      <div className="flex w-full flex-col items-center gap-4">
        <OtpInput autoFocus={mode === "page"} isDisabled={isBusy} isInvalid={flow.isOtpInvalid} label="کد تایید ۶ رقمی" onChange={flow.changeOtp} value={flow.otp} />

        {step === "set-password-otp" ? null : (
          <AuthGhostButton isDisabled={isBusy} onPress={flow.editPhone} tone="strong">
            تغییر شماره موبایل
          </AuthGhostButton>
        )}
      </div>

      <AuthSubmit isDisabled={flow.otp.length < OTP_LENGTH || isBusy}>{flow.pending === "checking" ? "در حال بررسی کد..." : submitLabels[step]}</AuthSubmit>

      <div className="flex flex-col items-center gap-1.5">
        {flow.resendIn ? (
          <p className="text-xs font-bold text-muted">
            ارسال مجدد کد تایید تا{" "}
            <span className="inline-block tabular-nums" dir="ltr">
              {flow.resendIn}
            </span>
          </p>
        ) : (
          <AuthGhostButton isDisabled={isBusy} onPress={flow.resendCode} tone="brand">
            ارسال مجدد کد تایید
          </AuthGhostButton>
        )}

        {step === "set-password-otp" ? (
          <AuthGhostButton isDisabled={isBusy} onPress={flow.skipPassword} tone="muted">
            رد کردن و ادامه
          </AuthGhostButton>
        ) : (
          <AuthGhostButton isDisabled={isBusy} onPress={flow.choosePassword} tone="muted">
            {step === "reset-otp" ? "بازگشت به ورود با رمز عبور" : "ورود با رمز عبور"}
          </AuthGhostButton>
        )}
      </div>
    </Form>
  );
}
