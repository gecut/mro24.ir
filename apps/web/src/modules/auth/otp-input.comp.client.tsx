"use client";

import { InputOTP } from "@heroui/react";

import { toPersianDigits } from "@nexload-sdk/persian/digits";

import { sanitizeOtpCode } from "./otp-code.util";
import { OTP_LENGTH } from "./otp-length.constants";
import { useWebOtp } from "./web-otp.feature.client";

export type OtpInputProps = {
  autoFocus?: boolean;
  isDisabled: boolean;
  isInvalid: boolean;
  label: string;
  /** Gets what the keyboard typed, in any digits, or the code that the browser read from the SMS. */
  onChange: (typed: string) => void;
  /** Latin digits. */
  value: string;
};

const slots = Array.from({ length: OTP_LENGTH }, (_, index) => index);

/** The boxes of a code from an SMS, with Persian digits. */
export function OtpInput({ autoFocus = false, isDisabled, isInvalid, label, onChange, value }: OtpInputProps) {
  useWebOtp(onChange);

  return (
    <div className="flex w-full justify-center" dir="ltr">
      <InputOTP
        aria-label={label}
        autoComplete="one-time-code"
        autoFocus={autoFocus}
        className="mx-auto flex justify-center"
        inputMode="numeric"
        isDisabled={isDisabled}
        isInvalid={isInvalid}
        maxLength={OTP_LENGTH}
        onChange={onChange}
        pasteTransformer={(pasted) => toPersianDigits(sanitizeOtpCode(pasted).slice(0, OTP_LENGTH))}
        pattern="^[0-9۰-۹٠-٩]+$"
        value={toPersianDigits(value)}
      >
        <InputOTP.Group className="flex items-center justify-center gap-1.5 sm:gap-3">
          {slots.map((index) => (
            <InputOTP.Slot
              className="size-10 rounded-xl bg-surface text-2xl font-black text-foreground tabular-nums sm:size-12"
              data-filled={value[index] ? "true" : undefined}
              data-invalid={isInvalid ? "true" : undefined}
              index={index}
              key={index}
            />
          ))}
        </InputOTP.Group>
      </InputOTP>
    </div>
  );
}
