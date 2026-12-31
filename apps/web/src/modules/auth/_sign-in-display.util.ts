import { formatPaddedNumber } from "@/shared/lib";
import { toPersianDigits } from "@nexload-sdk/persian/digits";

/** A mobile number in groups, `۰۹۱۲ ۳۴۵ ۶۷۸۹`, also while it is typed. */
export function groupedPhone(phone: string): string {
  return toPersianDigits([phone.slice(0, 4), phone.slice(4, 7), phone.slice(7)].filter(Boolean).join(" "));
}

/** Seconds as `۰۱:۰۵`. */
export function countdown(seconds: number): string {
  return `${formatPaddedNumber(Math.floor(seconds / 60))}:${formatPaddedNumber(seconds % 60)}`;
}
