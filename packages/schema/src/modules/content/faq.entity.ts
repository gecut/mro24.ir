import * as z from "zod";

import { defineEntity, field } from "@nexload-sdk/payload-schema";

export const faqEntity = defineEntity({
  name: "Faq",
  fields: {
    question: field.text({ payload: { label: "پرسش", }, required: true, trim: true, }),
    answer: field.richText({ payload: { label: "پاسخ", }, schema: z.unknown(), }),
    sortOrder: field.number({
      defaultValue: 0,
      integer: true,
      payload: {
        admin: { description: "عدد کوچک‌تر، زودتر دیده می‌شود.", },
        index: true,
        label: "ترتیب نمایش",
      },
    }),
    published: field.boolean({ defaultValue: false, payload: { index: true, label: "نمایش در سایت", }, }),
  },
});
