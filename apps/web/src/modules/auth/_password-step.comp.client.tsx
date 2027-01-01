"use client";

import { Form } from "@heroui/react";

import type { AuthStepProps } from "./_step.types";

import { AuthGhostButton } from "./_ghost-button.comp.client";
import { AuthPasswordField } from "./_password-field.comp.client";
import { AuthSubmit } from "./_submit.comp.client";

export function AuthPasswordStep({ flow, mode }: AuthStepProps) {
  const isBusy = flow.pending !== null;

  return (
    <Form
      className="flex w-full flex-col items-center gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        flow.submitPassword();
      }}
      validationBehavior="aria"
    >
      <AuthPasswordField
        autoComplete="current-password"
        autoFocus={mode === "page"}
        error={flow.fieldError}
        isInvalid={Boolean(flow.fieldError)}
        label="رمز عبور"
        name="password"
        onChange={flow.changePassword}
        placeholder="رمز عبور خود را وارد کنید"
        value={flow.password}
      />

      <AuthSubmit isDisabled={isBusy || !flow.password.trim()}>{flow.pending === "checking" ? "در حال ورود..." : "ورود"}</AuthSubmit>

      <div className="flex flex-col items-center gap-1 pt-1">
        <div className="flex flex-wrap items-center justify-center gap-2">
          <AuthGhostButton isDisabled={isBusy} onPress={flow.submitPhone} tone="brand">
            ورود با کد یکبارمصرف
          </AuthGhostButton>
          <AuthGhostButton isDisabled={isBusy} onPress={() => void flow.forgetPassword()} tone="muted">
            فراموشی رمز عبور
          </AuthGhostButton>
        </div>

        <AuthGhostButton isDisabled={isBusy} onPress={flow.editPhone} tone="strong">
          تغییر شماره موبایل
        </AuthGhostButton>
      </div>
    </Form>
  );
}
