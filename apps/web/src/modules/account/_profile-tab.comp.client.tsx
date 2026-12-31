"use client";

import { Button } from "@heroui/react";

import { passwordLength } from "@/modules/auth/features";
import { formatNumber } from "@/shared/lib";
import { showToast, useOpening } from "@/shared/ui";
import { toPersianDigits } from "@nexload-sdk/persian/digits";

import type { AccountUser } from "./profile.types";

import { CodeField } from "./_code-field.comp.client";
import { useIdentityCode } from "./_identity-code.feature.client";
import { PhoneSheet } from "./_phone-sheet.comp.client";
import { ProfileField } from "./_profile-field.comp.client";
import { ProfileSheet } from "./_profile-sheet.comp.client";
import { useAccountPasswordChange } from "./password-change.feature.client";
import { useAccountProfile } from "./profile.feature.client";
import { useSignOut } from "./sign-out.feature.client";

/** Who the member is, the way out, and the password. */
export function ProfileTab({ user }: { user: AccountUser }) {
  const identity = useIdentityCode();
  const profile = useAccountProfile({ onPhoneChanged: identity.forget, tell: showToast, user });
  const password = useAccountPasswordChange({ hasPassword: user.hasPassword, identity, tell: showToast });
  const { isPending: isSigningOut, signOut } = useSignOut(showToast);
  const phoneOpening = useOpening(profile.phoneChange.isOpen);
  const { codeStep, hasPassword } = password;

  return (
    <>
      <div className="space-y-4 rounded-3xl bg-default/60 p-6">
        <h2 className="text-lg font-black text-foreground">اطلاعات پروفایل</h2>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <ProfileField autoComplete="name" label="نام و نام خانوادگی" name="profile-fullname" onChange={profile.setFullName} value={profile.values.fullName} />
          <ProfileField autoComplete="tel" inputMode="tel" label="شماره موبایل" name="profile-phone" onChange={profile.setPhone} type="tel" value={toPersianDigits(profile.values.phone)} />
          <ProfileField autoComplete="email" inputMode="email" label="ایمیل" name="profile-email" onChange={profile.setEmail} value={profile.values.email} />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button className="w-full rounded-lg px-5 py-2.5 text-sm font-bold sm:w-auto" isDisabled={profile.isPending} onPress={() => void profile.save()} variant="primary">
            ذخیره تغییرات پروفایل
          </Button>

          <Button className="w-full rounded-lg px-5 py-2.5 text-sm font-bold sm:w-auto" isDisabled={isSigningOut} onPress={() => void signOut()} variant="danger">
            {isSigningOut ? "در حال خروج..." : "خروج از حساب کاربری"}
          </Button>
        </div>
      </div>

      <div className="mt-4 space-y-4 rounded-3xl bg-default/60 p-6">
        <h2 className="text-lg font-black text-foreground">{hasPassword ? "تغییر رمز عبور" : "تعیین رمز عبور (اختیاری)"}</h2>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {hasPassword ? (
            <ProfileField
              autoComplete="current-password"
              isLtr
              label="رمز عبور فعلی"
              name="profile-current-password"
              onChange={password.setCurrentPassword}
              type="password"
              value={password.currentPassword}
            />
          ) : null}

          <ProfileField
            autoComplete="new-password"
            isLtr
            label="رمز عبور جدید"
            name="profile-new-password"
            onChange={password.setNewPassword}
            placeholder={`حداقل ${formatNumber(passwordLength.min)} کاراکتر`}
            type="password"
            value={password.newPassword}
          />
        </div>

        <Button className="w-full rounded-lg px-5 py-2.5 text-sm font-bold sm:w-auto" isDisabled={password.isPending} onPress={() => void password.save()} variant="secondary">
          {password.isPending ? "در حال ذخیره..." : hasPassword ? "به‌روزرسانی رمز عبور" : "ثبت رمز عبور"}
        </Button>
      </div>

      {phoneOpening > 0 ? <PhoneSheet key={phoneOpening} change={profile.phoneChange} currentPhone={profile.savedPhone} hasPassword={hasPassword} identity={identity} /> : null}

      <ProfileSheet
        description="کدی را که به شماره موبایل شما فرستادیم وارد کنید تا رمز عبور ذخیره شود."
        isDisabled={password.isPending}
        isOpen={codeStep.isOpen}
        onOpenChange={(open) => {
          if (!open) codeStep.close();
        }}
        onSubmit={() => void codeStep.submit()}
        submitLabel={password.isPending ? "در حال ذخیره..." : "ثبت رمز عبور"}
        title="تعیین رمز عبور"
      >
        <CodeField code={codeStep.code} error={codeStep.error} isPending={password.isPending} onResend={() => void codeStep.resend()} onType={codeStep.type} secondsLeft={codeStep.secondsLeft} />
      </ProfileSheet>
    </>
  );
}
