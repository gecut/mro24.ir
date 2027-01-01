"use client";

import type { ReactNode } from "react";

import { Smartphone } from "@solar-icons/react-perf/category/devices/Bold";
import { LockPassword, ShieldKeyhole } from "@solar-icons/react-perf/category/security/Bold";
import Image from "next/image";
import Link from "next/link";
import { match } from "ts-pattern";

import { BRAND_NAME, brandAssets } from "@/shared/lib";

import type { AuthStep } from "./_flow-state.util";
import type { AuthMode } from "./_step.types";

export type AuthHeadingProps = {
  mode: AuthMode;
  phone: string;
  reason?: string;
  step: AuthStep;
};

const titles: Record<AuthStep, string> = {
  otp: "تایید شماره موبایل",
  password: "ورود با رمز عبور",
  phone: `ورود به ${BRAND_NAME}`,
  "reset-otp": "تایید کد بازیابی",
  "reset-password": "تعیین رمز عبور جدید",
  "set-password": "تعیین رمز عبور",
  "set-password-otp": "تایید شماره موبایل",
};

function Logo({ mode }: { mode: AuthMode }) {
  if (mode === "modal") return <Image alt={BRAND_NAME} className="size-12 object-contain" height={48} src={brandAssets.logo} unoptimized width={48} />;

  return (
    <Link aria-label={`صفحه اصلی ${BRAND_NAME}`} className="inline-flex transition-opacity hover:opacity-85" href="/">
      <Image alt={BRAND_NAME} className="size-14 object-contain" height={56} preload src={brandAssets.logo} unoptimized width={56} />
    </Link>
  );
}

function Badge({ children }: { children: ReactNode }) {
  return <span className="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">{children}</span>;
}

/** What the number below is for. */
function ForPhone({ children, phone }: { children: ReactNode; phone: string }) {
  return (
    <div className="space-y-0.5">
      <p className="text-xs leading-relaxed text-muted">{children}</p>
      <p className="text-xs font-black tracking-wider text-foreground tabular-nums" dir="ltr">
        {phone}
      </p>
    </div>
  );
}

/** The picture, the title and the sentence of a step. */
export function AuthHeading({ mode, phone, reason, step }: AuthHeadingProps) {
  const Title = mode === "page" ? "h1" : "p";

  return (
    <div className="flex flex-col items-center gap-3 text-center">
      {match(step)
        .with("phone", () => <Logo mode={mode} />)
        .with("otp", "reset-otp", "set-password-otp", () => <Badge><Smartphone size={28} /></Badge>)
        .with("set-password", () => <Badge><ShieldKeyhole size={28} /></Badge>)
        .with("password", "reset-password", () => <Badge><LockPassword size={28} /></Badge>)
        .exhaustive()}

      <div className="space-y-1.5">
        <Title className="text-xl font-black tracking-tight text-foreground">{titles[step]}</Title>
        {match(step)
          .with("phone", () => <p className="max-w-[280px] text-xs leading-relaxed text-muted">{reason ?? "یا ساخت حساب کاربری جدید"}</p>)
          .with("otp", "set-password-otp", () => <ForPhone phone={phone}>کد تایید ۶ رقمی ارسال‌شده به</ForPhone>)
          .with("reset-otp", () => <ForPhone phone={phone}>کد بازیابی ۶ رقمی ارسال‌شده به</ForPhone>)
          .with("password", () => <ForPhone phone={phone}>رمز عبور حساب کاربری</ForPhone>)
          .with("reset-password", () => <ForPhone phone={phone}>رمز عبور جدید برای شماره</ForPhone>)
          .with("set-password", () => (
            <p className="max-w-[290px] text-xs leading-relaxed text-muted">
              حساب شما با شماره{" "}
              <span className="font-black text-foreground tabular-nums" dir="ltr">
                {phone}
              </span>{" "}
              ساخته شد. تعیین رمز عبور اختیاری است.
            </p>
          ))
          .exhaustive()}
      </div>
    </div>
  );
}
