import { toPersianDigits } from "@nexload-sdk/persian/digits";

/** A phone number of the shop as people read it, such as «۰۲۱-۰۰۰۰۰۰۰۰». */
export function phoneText(phone: string): string {
  return toPersianDigits(phone);
}

/** The address that calls it. */
export function phoneHref(phone: string): `tel:${string}` {
  return `tel:${phone.replace(/[^\d+]/gu, "")}`;
}
