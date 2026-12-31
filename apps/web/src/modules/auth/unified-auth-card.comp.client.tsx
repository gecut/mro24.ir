"use client";

import Link from "next/link";
import { match } from "ts-pattern";

import { BRAND_NAME } from "@/shared/lib";
import { Ltr, TextButton } from "@/shared/ui";

import { EditPhoneButton } from "./_edit-phone-button.comp.client";
import { AuthHeading } from "./_heading.comp";
import { OtpForm } from "./_otp-form.comp.client";
import { PasswordForm } from "./_password-form.comp.client";
import { SkippedCartNotice } from "./_skipped-cart-notice.comp.client";
import { useUnifiedAuthCard } from "./unified-auth-card.feature.client";

const switchClassName =
  "type-caption text-muted pointer-fine:hover:text-foreground duration-fast inline-flex min-h-control-sm cursor-pointer items-center px-3 font-semibold transition-colors";
const legalLinkClassName = "text-foreground underline underline-offset-4";

/**
 * Sign-in or sign-up on one page. The SMS code leads; the password is one quiet switch away, not a
 * second tab of equal weight. The title follows the step, so the visitor always reads what to do now.
 */
export function UnifiedAuthCard() {
  const { canSwitch, mode, otp, passwordSignIn, skippedCart, switchTo } = useUnifiedAuthCard();

  if (skippedCart) {
    return <SkippedCartNotice items={skippedCart.items} onContinue={skippedCart.proceed} />;
  }

  return match(mode)
    .with("otp", () =>
      otp.step === "phone" ? (
        <>
          <AuthHeading
            description={otp.explanation}
            title={`ورود به ${BRAND_NAME}`}
          />
          <div className="grid justify-items-center gap-3 *:first:w-full">
            <OtpForm otp={otp} />
            <TextButton
              className={switchClassName}
              isDisabled={!canSwitch}
              onPress={() => switchTo("password")}
              type="button"
            >
              ورود با رمز عبور
            </TextButton>
            <p className="type-label text-muted text-center font-normal">
              با ادامه،{" "}
              <Link className={legalLinkClassName} href="/terms">
                قوانین
              </Link>{" "}
              و{" "}
              <Link className={legalLinkClassName} href="/privacy">
                حریم خصوصی
              </Link>{" "}
              {BRAND_NAME} را می‌پذیرید.
            </p>
          </div>
        </>
      ) : (
        <>
          <AuthHeading
            description={
              <>
                کد به{" "}
                <span className="text-foreground font-semibold tabular-nums">
                  <Ltr>{otp.phone}</Ltr>
                </span>{" "}
                پیامک شد.{" "}
                <EditPhoneButton isPending={otp.isPending} onEdit={otp.editPhone} />
              </>
            }
            title="کد تأیید را وارد کنید"
          />
          <OtpForm otp={otp} />
        </>
      ),
    )
    .with("password", () => (
      <>
        <AuthHeading
          description="با شماره موبایل و رمزی که در حساب‌تان ساخته‌اید وارد شوید."
          title="ورود با رمز عبور"
        />
        <div className="grid justify-items-center gap-3 *:first:w-full">
          <PasswordForm passwordSignIn={passwordSignIn} />
          <TextButton
            className={switchClassName}
            isDisabled={!canSwitch}
            onPress={() => switchTo("otp")}
            type="button"
          >
            ورود با کد پیامکی
          </TextButton>
        </div>
      </>
    ))
    .exhaustive();
}
