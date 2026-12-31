"use client";

import { Button } from "@heroui/react";

import { OtpInput } from "@/modules/auth";
import { countdown } from "@/modules/auth/features";

export type CodeFieldProps = {
  code: string;
  error: null | string | undefined;
  isPending: boolean;
  onResend: () => void;
  onType: (typed: string) => void;
  secondsLeft: number;
};

/** The code of an SMS inside a sheet of the profile. */
export function CodeField({ code, error, isPending, onResend, onType, secondsLeft }: CodeFieldProps) {
  return (
    <div className="flex flex-col items-center gap-4">
      <OtpInput autoFocus isDisabled={isPending} isInvalid={Boolean(error)} label="کد تایید ۶ رقمی" onChange={onType} value={code} />
      {error ? (
        <p className="text-center text-xs font-bold text-danger" role="alert">
          {error}
        </p>
      ) : null}
      {secondsLeft > 0 ? (
        <p className="text-xs font-bold text-muted">
          ارسال مجدد کد تایید تا{" "}
          <span className="inline-block tabular-nums" dir="ltr">
            {countdown(secondsLeft)}
          </span>
        </p>
      ) : (
        <Button className="h-auto! min-h-9! rounded-lg px-3 py-1.5 text-xs font-bold text-primary hover:bg-primary/10" isDisabled={isPending} onPress={onResend} size="sm" variant="ghost">
          ارسال مجدد کد تایید
        </Button>
      )}
    </div>
  );
}
