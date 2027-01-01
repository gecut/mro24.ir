import { defineEntity } from "@nexload-sdk/payload-schema";

import { ltrTextField } from "../fields/index";
import { limitedText, limitedTextarea } from "./page-kit.util";

const PHONE = /^[+0-9][0-9\- ]{3,23}$/u;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/u;

const phoneField = (label: string) => ltrTextField({
  label,
  maxLength: 24,
  nullable: true,
  pattern: PHONE,
  patternMessage: "شماره را فقط با رقم انگلیسی بنویسید؛ مثلاً 02100000000.",
});

/** The contact details of the footer and the contact page. An empty one is not drawn. */
export const contactInfoEntity = defineEntity({
  name: "ContactInfo",
  fields: {
    phone: phoneField("تلفن ثابت"),
    mobile: phoneField("تلفن همراه"),
    email: ltrTextField({
      label: "ایمیل",
      maxLength: 320,
      nullable: true,
      pattern: EMAIL,
      patternMessage: "ایمیل درست نیست؛ مثلاً support@example.com.",
    }),
    hours: limitedText(120, { description: "مثلاً «همه‌روزه ۸ تا ۲۲».", label: "ساعات پاسخگویی", }),
    address: limitedTextarea(300, { label: "نشانی فروشگاه", }),
    promoTitle: limitedText(120, {
      description: "کادر سبز صفحه تماس. اگر عنوان خالی باشد، کادر دیده نمی‌شود.",
      label: "عنوان کادر تبلیغ",
    }),
    promoText: limitedTextarea(300, { label: "متن کادر تبلیغ", }),
  },
});
