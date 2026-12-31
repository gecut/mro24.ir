"use client";

import { Button } from "@heroui/react";
import { match } from "ts-pattern";

import { toPersianDigits } from "@nexload-sdk/persian/digits";

import type { IdentityCode } from "./_identity-code.feature.client";
import type { AccountProfile } from "./profile.feature.client";

import { CodeField } from "./_code-field.comp.client";
import { ProfileField } from "./_profile-field.comp.client";
import { ProfileSheet } from "./_profile-sheet.comp.client";
import { useAccountPhoneChange } from "./phone-change.feature.client";

export type PhoneSheetProps = {
  change: AccountProfile["phoneChange"];
  currentPhone: string;
  hasPassword: boolean;
  identity: IdentityCode;
};

/** A new number: first the proof that the account is theirs, then the code to the new number. */
export function PhoneSheet({ change, currentPhone, hasPassword, identity }: PhoneSheetProps) {
  const phone = useAccountPhoneChange({ currentPhone, hasPassword, identity, initialPhone: change.newPhone, onChanged: change.done });
  const { errors, isPending, proofKind, step } = phone;
  const texts = match(step)
    .with("details", () => ({
      description: proofKind === "password" ? "برای تغییر شماره، رمز عبور فعلی خود را وارد کنید." : "برای تغییر شماره، ابتدا یک کد به شماره فعلی شما می‌فرستیم.",
      submit: "ارسال کد تایید",
    }))
    .with("identity", () => ({ description: `کدی را که به شماره فعلی ${toPersianDigits(currentPhone)} فرستادیم وارد کنید.`, submit: "تایید کد" }))
    .with("confirm", () => ({ description: `کدی را که به شماره تازه ${toPersianDigits(phone.phone)} فرستادیم وارد کنید.`, submit: "تایید و تغییر شماره" }))
    .exhaustive();

  return (
    <ProfileSheet
      description={texts.description}
      isDisabled={isPending}
      isOpen={change.isOpen}
      onOpenChange={change.setOpen}
      onSubmit={() => void phone.submit()}
      submitLabel={isPending ? "در حال بررسی..." : texts.submit}
      title="تغییر شماره موبایل"
    >
      {match(step)
        .with("details", () => (
          <div className="space-y-3 rounded-2xl bg-default/60 p-3">
            <ProfileField error={errors.phone} inputMode="tel" isLtr label="شماره موبایل تازه" name="new-phone" onChange={phone.setPhone} type="tel" value={toPersianDigits(phone.phone)} />
            {proofKind === "password" ? (
              <>
                <ProfileField
                  autoComplete="current-password"
                  error={errors.proof}
                  isLtr
                  label="رمز عبور فعلی"
                  name="phone-current-password"
                  onChange={phone.setPassword}
                  type="password"
                  value={phone.password}
                />
                <Button className="h-auto! min-h-9! rounded-lg px-3 py-1.5 text-xs font-bold text-primary hover:bg-primary/10" isDisabled={isPending} onPress={phone.switchToCodeProof} size="sm" variant="ghost">
                  رمز عبور را به یاد ندارم
                </Button>
              </>
            ) : null}
          </div>
        ))
        .with("identity", () => (
          <CodeField code={phone.identityCode} error={errors.proof} isPending={isPending} onResend={() => void phone.resendIdentityCode()} onType={phone.typeIdentityCode} secondsLeft={identity.secondsLeft} />
        ))
        .with("confirm", () => (
          <CodeField code={phone.confirmCode} error={errors.code} isPending={isPending} onResend={() => void phone.resendConfirmCode()} onType={phone.typeConfirmCode} secondsLeft={phone.confirmSecondsLeft} />
        ))
        .exhaustive()}
      {step === "details" ? null : (
        <div className="mt-2 flex justify-center">
          <Button className="h-auto! min-h-9! rounded-lg px-3 py-1.5 text-xs font-extrabold text-foreground hover:bg-surface" isDisabled={isPending} onPress={phone.editPhone} size="sm" variant="ghost">
            تغییر شماره موبایل
          </Button>
        </div>
      )}
      {errors.form ? (
        <p className="mt-3 text-center text-xs font-bold text-danger" role="alert">
          {errors.form}
        </p>
      ) : null}
    </ProfileSheet>
  );
}
