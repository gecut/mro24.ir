"use client";

import { Alert } from "@heroui/react";
import { match } from "ts-pattern";

import { showToast } from "@/shared/ui";

import type { AuthMode } from "./_step.types";

import { AuthHeading } from "./_heading.comp.client";
import { AuthNewPasswordStep } from "./_new-password-step.comp.client";
import { AuthOtpStep } from "./_otp-step.comp.client";
import { AuthPasswordStep } from "./_password-step.comp.client";
import { AuthPhoneStep } from "./_phone-step.comp.client";
import { type AuthFlowOptions, useAuthFlow } from "./auth-flow.feature.client";

export type AuthFlowViewProps = Pick<AuthFlowOptions, "codesRef" | "onSignedIn"> & {
  mode: AuthMode;
  /** Why the visitor is asked to sign in, under the first title. */
  reason?: string;
};

/** The sign-in, the same in the page and in the modal. */
export function AuthFlowView({ codesRef, mode, onSignedIn, reason }: AuthFlowViewProps) {
  const flow = useAuthFlow({ codesRef, onSignedIn, tell: showToast });

  const content = (
    <div
      className={
        mode === "modal"
          ? "mx-auto flex w-full max-w-[360px] flex-col items-center space-y-6 pt-3 pb-2 text-center"
          : "w-full max-w-[380px] space-y-6 text-center"
      }
    >
      <AuthHeading mode={mode} phone={flow.phone} reason={reason} step={flow.step} />

      {flow.generalError ? (
        <Alert aria-live="assertive" className="w-full justify-center rounded-xl bg-red-50 text-center text-red-600" role="alert" status="danger">
          <Alert.Indicator className="text-red-600" />
          <Alert.Content>
            <Alert.Description className="text-xs font-bold leading-relaxed text-red-600">{flow.generalError}</Alert.Description>
          </Alert.Content>
        </Alert>
      ) : null}

      {match(flow.step)
        .with("phone", () => <AuthPhoneStep flow={flow} mode={mode} />)
        .with("otp", "reset-otp", "set-password-otp", (step) => <AuthOtpStep flow={flow} key={step} mode={mode} step={step} />)
        .with("password", () => <AuthPasswordStep flow={flow} mode={mode} />)
        .with("reset-password", "set-password", (step) => <AuthNewPasswordStep flow={flow} key={step} mode={mode} step={step} />)
        .exhaustive()}
    </div>
  );

  if (mode === "modal") return content;

  return (
    <main className="flex min-h-dvh w-full items-center justify-center bg-background px-4 py-8" dir="rtl">
      {content}
    </main>
  );
}
