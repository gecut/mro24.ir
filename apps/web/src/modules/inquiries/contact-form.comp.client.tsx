"use client";

import { Button, Input, Label, TextArea, TextField } from "@heroui/react";

import { BRAND_NAME } from "@/shared/lib";
import { showToast } from "@/shared/ui";

import { useInquiryContactForm } from "./contact-form.feature.client";

const labelClassName = "text-xs font-bold text-foreground";
const fieldClassName = "w-full rounded-lg bg-background px-4 text-sm text-foreground placeholder:text-field-placeholder";

export function ContactForm() {
  const { isPending, isSent, set, submit, values } = useInquiryContactForm(showToast);

  return (
    <form
      className="flex h-full w-full flex-col justify-between gap-4 rounded-3xl bg-default/60 p-6"
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
    >
      <div className="space-y-4">
        <h2 className="text-lg font-black text-foreground">ارسال پیام به پشتیبانی {BRAND_NAME}</h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <TextField className="w-full space-y-1.5" name="fullName">
            <Label className={labelClassName}>نام و نام خانوادگی</Label>
            <Input
              autoComplete="name"
              className={fieldClassName}
              maxLength={160}
              onChange={(event) => set("fullName", event.target.value)}
              placeholder="نام و نام خانوادگی"
              value={values.fullName}
              variant="secondary"
            />
          </TextField>

          <TextField className="w-full space-y-1.5" name="phone">
            <Label className={labelClassName}>شماره تماس</Label>
            <Input
              autoComplete="tel"
              className={`${fieldClassName} text-right`}
              dir="rtl"
              onChange={(event) => set("phone", event.target.value)}
              placeholder="۰۹۱۲۳۴۵۶۷۸۹"
              type="tel"
              value={values.phone}
              variant="secondary"
            />
          </TextField>
        </div>

        <TextField className="w-full space-y-1.5" name="message">
          <Label className={labelClassName}>متن پیام</Label>
          <TextArea
            className={`${fieldClassName} py-3`}
            maxLength={4_000}
            onChange={(event) => set("message", event.target.value)}
            placeholder="پیام یا پرسش خود را بنویسید..."
            rows={5}
            value={values.message}
            variant="secondary"
          />
        </TextField>
      </div>

      <div className="space-y-2 pt-2">
        <Button className="rounded-lg px-7 text-sm font-bold" isDisabled={isPending} type="submit" variant="primary">
          {isPending ? "در حال ارسال..." : "ارسال پیام"}
        </Button>

        {isSent ? <p className="text-xs font-bold text-primary">پیام شما با موفقیت ثبت شد.</p> : null}
      </div>
    </form>
  );
}
