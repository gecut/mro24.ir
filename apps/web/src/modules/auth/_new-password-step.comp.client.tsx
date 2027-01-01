"use client";

import { Button, Form } from "@heroui/react";
import { match } from "ts-pattern";

import type { AuthStepProps } from "./_step.types";

import { AuthGhostButton } from "./_ghost-button.comp.client";
import { AuthPasswordField } from "./_password-field.comp.client";
import { AuthSubmit } from "./_submit.comp.client";

export type AuthNewPasswordStepProps = AuthStepProps & { step: "reset-password" | "set-password" };

/** A new password after a forgotten one, or the first one of a new account, which may be skipped. */
export function AuthNewPasswordStep({ flow, mode, step }: AuthNewPasswordStepProps) {
  const isBusy = flow.pending !== null;
  const texts = match(step)
    .with("reset-password", () => ({
      again: "تکرار رمز عبور جدید",
      label: "رمز عبور جدید",
      pending: "در حال ذخیره رمز...",
      placeholder: "رمز عبور جدید (حداقل ۸ کاراکتر)",
      submit: "ذخیره رمز جدید و ورود",
    }))
    .with("set-password", () => ({
      again: "تکرار رمز عبور",
      label: "رمز عبور (اختیاری)",
      pending: "در حال ذخیره رمز...",
      placeholder: "رمز عبور اختیاری (حداقل ۸ کاراکتر)",
      submit: "ذخیره رمز عبور و ادامه",
    }))
    .exhaustive();

  return (
    <Form
      className="flex w-full flex-col items-center gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        flow.submitNewPassword();
      }}
      validationBehavior="aria"
    >
      <AuthPasswordField
        autoComplete="new-password"
        autoFocus={mode === "page"}
        isInvalid={Boolean(flow.fieldError)}
        label={texts.label}
        name="new-password"
        onChange={flow.changeNewPassword}
        placeholder={texts.placeholder}
        value={flow.newPassword}
      />
      <AuthPasswordField
        autoComplete="new-password"
        error={flow.fieldError}
        isInvalid={Boolean(flow.fieldError)}
        label={texts.again}
        name="confirm-password"
        onChange={flow.changeConfirmPassword}
        placeholder={texts.again}
        value={flow.confirmPassword}
      />

      <AuthSubmit isDisabled={isBusy}>{isBusy ? texts.pending : texts.submit}</AuthSubmit>

      {step === "reset-password" ? (
        <AuthGhostButton isDisabled={isBusy} onPress={flow.editPhone} tone="strong">
          تغییر شماره موبایل
        </AuthGhostButton>
      ) : (
        <Button
          className="h-auto! min-h-10! w-full rounded-xl text-xs font-bold text-muted hover:bg-surface hover:text-foreground"
          fullWidth
          isDisabled={isBusy}
          onPress={flow.skipPassword}
          size="md"
          variant="ghost"
        >
          رد کردن و ادامه
        </Button>
      )}
    </Form>
  );
}
