import * as z from "zod";

import { defineEntity, field } from "@nexload-sdk/payload-schema";

const iranianPhoneSchema = z.string().trim()
  .regex(/^(?:\+98|0)?9\d{9}$/u);

export const inquiryEntity = defineEntity({
  name: "Inquiry",
  fields: {
    fullName: field.text({ maxLength: 160, payload: { label: "نام و نام خانوادگی", }, required: true, trim: true, }),
    phone: field.text({
      maxLength: 24,
      payload: { label: "شماره موبایل", admin: { className: "ltr-field", rtl: false, }, },
      required: true,
      trim: true,
    }),
    message: field.textarea({
      maxLength: 4_000,
      payload: { label: "متن پیام", admin: { description: "متن مشتری است؛ آن را تغییر ندهید.", }, },
      required: true,
      trim: true,
    }),
    status: field.select({
      defaultValue: "new",
      labels: { "in-review": "در حال بررسی", new: "تازه", rejected: "ردشده", resolved: "رسیدگی‌شده", },
      payload: {
        index: true,
        label: "وضعیت",
        admin: { description: "بعد از جواب دادن، «رسیدگی‌شده» را انتخاب کنید.", },
      },
      required: true,
      values: [
        "new",
        "in-review",
        "resolved",
        "rejected"
      ] as const,
    }),
  },
});

export const contactInquiryInputSchema = z.object({
  fullName: inquiryEntity.fields.fullName.schema,
  message: inquiryEntity.fields.message.schema,
  phone: iranianPhoneSchema,
});
