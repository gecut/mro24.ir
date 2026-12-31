"use client";

import { FieldError, Form, Input, TextField } from "@heroui/react";

import { BRAND_NAME } from "@/shared/lib";

import type { AuthStepProps } from "./_step.types";

import { AuthGhostButton } from "./_ghost-button.comp.client";
import { AuthSubmit } from "./_submit.comp.client";

export function AuthPhoneStep({ flow, mode }: AuthStepProps) {
  const isBusy = flow.pending !== null;

  return (
    <Form
      className="flex w-full flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        flow.submitPhone();
      }}
      validationBehavior="aria"
    >
      <TextField aria-label="شماره موبایل" className="w-full space-y-2 text-center" isInvalid={Boolean(flow.fieldError)} name="phone">
        <Input
          aria-label="شماره موبایل"
          autoComplete="tel"
          autoFocus={mode === "page"}
          className="w-full rounded-xl bg-surface px-4 text-center text-sm font-bold tracking-wider text-foreground tabular-nums placeholder:text-center placeholder:text-field-placeholder"
          dir="ltr"
          inputMode="numeric"
          onChange={(event) => flow.changePhone(event.target.value)}
          onPaste={(event) => {
            const pasted = event.clipboardData.getData("text");

            if (!pasted) return;
            event.preventDefault();
            flow.changePhone(pasted);
          }}
          placeholder="۰۹۱۲ ۳۴۵ ۶۷۸۹"
          type="tel"
          value={flow.phone}
          variant="secondary"
        />
        {flow.fieldError ? <FieldError className="block w-full text-center text-xs font-bold text-red-600">{flow.fieldError}</FieldError> : null}
      </TextField>

      <AuthSubmit isDisabled={isBusy}>{flow.pending === "sending" ? "در حال ارسال کد..." : "دریافت کد تایید ۶ رقمی"}</AuthSubmit>

      <div className="flex flex-col items-center gap-2 pt-1">
        <AuthGhostButton isDisabled={isBusy} onPress={flow.choosePassword} tone="muted">
          ورود با رمز عبور
        </AuthGhostButton>

        <p className="max-w-[260px] text-[11px] leading-relaxed text-muted/80">با ادامه، قوانین و حریم خصوصی {BRAND_NAME} را می‌پذیرید.</p>
      </div>
    </Form>
  );
}
