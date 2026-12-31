/** The two delivery steps: the button, and the short message after it. */
export const deliverySteps = {
  delivered: { done: "تحویل ثبت شد.", label: "ثبت تحویل" },
  shipped: { done: "ارسال ثبت شد.", label: "ثبت ارسال" },
} as const;

/** The words for an order that the customer takes at the shop: «ارسال» would be wrong there. */
export const pickupSteps = {
  delivered: deliverySteps.delivered,
  shipped: { done: "به مشتری خبر داده می‌شود که سفارش آماده است.", label: "سفارش آماده تحویل است" },
} as const;

/** What a person reads after a deed. */
export const deedTexts = {
  cancelConflict: "لغو نشد. یا وضعیت سفارش عوض شده، یا پرداخت مشتری در حال بررسی است.",
  cancelled: "سفارش لغو شد.",
  codeSaved: "کد رهگیری ذخیره شد.",
} as const;
