"use client";

import { useState } from "react";
import {
  Button,
  Input,
  Label,
  TextArea,
  TextField,
  toast,
} from "@heroui/react";
import { useSubmitContactMutation } from "@/hooks/queries/useCatalogQueries";

export function ContactForm() {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const submitContactMutation = useSubmitContactMutation();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !message.trim()) {
      toast.warning("لطفاً نام و متن پیام خود را وارد کنید.");
      return;
    }
    try {
      await submitContactMutation.mutateAsync({
        name: name.trim(),
        phone: phone.trim(),
        message: message.trim(),
      });
      setSubmitted(true);
      setName("");
      setPhone("");
      setMessage("");
      toast.success("پیام شما با موفقیت ارسال شد", {
        description: "پشتیبانی مستر اُ در سریع‌ترین زمان پاسخ خواهد داد.",
      });
    } catch (error) {
      toast.danger("ارسال پیام ناموفق بود", {
        description:
          error instanceof Error ? error.message : "لطفاً دوباره تلاش کنید.",
      });
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="flex h-full w-full flex-col justify-between gap-4 rounded-3xl bg-default/60 p-6"
    >
      <div className="space-y-4">
        <h2 className="text-lg font-black text-foreground">
          ارسال پیام به پشتیبانی مستر اُ
        </h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <TextField name="contact-name" className="w-full space-y-1.5">
            <Label className="text-xs font-bold text-foreground">
              نام و نام خانوادگی
            </Label>
            <Input
              variant="secondary"
              placeholder="نام و نام خانوادگی"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-lg bg-background px-4 text-sm text-foreground placeholder:text-field-placeholder"
            />
          </TextField>

          <TextField name="contact-phone" className="w-full space-y-1.5">
            <Label className="text-xs font-bold text-foreground">
              شماره تماس
            </Label>
            <Input
              variant="secondary"
              dir="rtl"
              type="tel"
              placeholder="۰۹۱۲۳۴۵۶۷۸۹"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full rounded-lg bg-background px-4 text-right text-sm text-foreground placeholder:text-field-placeholder"
            />
          </TextField>
        </div>

        <TextField name="contact-message" className="w-full space-y-1.5">
          <Label className="text-xs font-bold text-foreground">متن پیام</Label>
          <TextArea
            variant="secondary"
            placeholder="پیام یا پرسش خود را بنویسید..."
            rows={5}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className="w-full rounded-lg bg-background px-4 py-3 text-sm text-foreground placeholder:text-field-placeholder"
          />
        </TextField>
      </div>

      <div className="space-y-2 pt-2">
        <Button
          type="submit"
          variant="primary"
          isDisabled={submitContactMutation.isPending}
          className="rounded-lg px-7 text-sm font-bold"
        >
          {submitContactMutation.isPending ? "در حال ارسال..." : "ارسال پیام"}
        </Button>

        {submitted ? (
          <p className="text-xs font-bold text-primary">
            پیام شما با موفقیت در دموی فروشگاه ثبت شد.
          </p>
        ) : null}
      </div>
    </form>
  );
}
