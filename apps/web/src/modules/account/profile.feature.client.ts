"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { z } from "zod";

import { sanitizePhoneNumber } from "@/modules/auth/features";
import { announceSessionRenewed, formatMobile, recipientNameOf, type Tell } from "@/shared/lib";
import { browserApi, readableApiError } from "@/shared/lib/client";

import type { AccountUser } from "./profile.types";

import { newPhoneError } from "./_change.util";
import { useSingleRun } from "./_single-run.feature.client";

export type AccountProfileOptions = {
  /** Call it when the number changed: a code to the old one proves nothing for the new one. */
  onPhoneChanged: () => void;
  tell: Tell;
  user: Pick<AccountUser, "displayName" | "email" | "phone">;
};

type ProfileValues = { email: string; fullName: string; phone: string };

const emailSchema = z.union([z.literal(""), z.email().max(320)]);

/** The name, the email and the number of the member under one button. A new number needs codes, so its sheet comes last. */
export function useAccountProfile({ onPhoneChanged, tell, user }: AccountProfileOptions) {
  const router = useRouter();
  const [saved, setSaved] = useState<ProfileValues>({ email: user.email ?? "", fullName: user.displayName ?? "", phone: formatMobile(user.phone) });
  /** What the member wrote and did not save. */
  const [draft, setDraft] = useState<Partial<ProfileValues>>({});
  const [isPhoneAsked, setPhoneAsked] = useState(false);
  const { isPending, run } = useSingleRun();
  const values = { ...saved, ...draft };
  const isPhoneNew = values.phone !== saved.phone;

  async function save() {
    const next = { email: values.email.trim(), fullName: values.fullName.trim() };
    const isChanged = next.email !== saved.email || next.fullName !== saved.fullName;
    const name = recipientNameOf(next.fullName);
    const wrong
      = isPhoneNew && newPhoneError(values.phone, saved.phone) !== null ? "لطفاً شماره موبایل معتبر وارد کنید."
        : isChanged && name === null ? "لطفاً نام و نام خانوادگی خود را کامل وارد کنید."
          : emailSchema.safeParse(next.email).success ? null
            : "لطفاً ایمیل معتبر وارد کنید.";

    if (wrong) {
      tell({ title: wrong, tone: "warning" });

      return;
    }
    await run(async () => {
      if (isChanged && name) {
        await browserApi.customers.updateProfile({ ...name, email: next.email });
        setSaved((now) => ({ ...now, ...next }));
        setDraft(({ phone }) => (phone === undefined ? {} : { phone }));
        router.refresh();
      }
      if (isChanged || !isPhoneNew) tell({ title: "اطلاعات پروفایل با موفقیت ذخیره شد", tone: "success" });
      if (isPhoneNew) setPhoneAsked(true);
    }, (error) => tell({ description: readableApiError(error), title: "ذخیره پروفایل ناموفق بود", tone: "danger" }));
  }

  return {
    isPending,
    /** The change of the number, in its own sheet: `newPhone` starts it. */
    phoneChange: {
      done(phone: string) {
        setSaved((now) => ({ ...now, phone: formatMobile(phone) }));
        setDraft(({ phone: _written, ...rest }) => rest);
        setPhoneAsked(false);
        onPhoneChanged();
        // The session goes on with a new cookie: the header, the server tree and the other member data load again with it.
        announceSessionRenewed();
        tell({ description: "از این به بعد با شماره تازه وارد شوید.", title: "شماره موبایل شما تغییر کرد", tone: "success" });
      },
      isOpen: isPhoneAsked,
      newPhone: values.phone,
      setOpen: setPhoneAsked,
    },
    save,
    /** The number that the shop has now. */
    savedPhone: saved.phone,
    setEmail: (email: string) => setDraft((now) => ({ ...now, email })),
    setFullName: (fullName: string) => setDraft((now) => ({ ...now, fullName })),
    /** Reads the digits of any keyboard. */
    setPhone: (typed: string) => setDraft((now) => ({ ...now, phone: sanitizePhoneNumber(typed) })),
    values,
  };
}

export type AccountProfile = ReturnType<typeof useAccountProfile>;
