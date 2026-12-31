import { formatMobile } from "@/shared/lib";
import { toPersianDigits } from "@nexload-sdk/persian/digits";

/** The mobile number of the member in groups, `۰۹۱۲ ۳۴۵ ۶۷۸۹`; the API answers in E.164. */
export function groupedMobile(value: string): string {
  const mobile = formatMobile(value);

  return toPersianDigits([mobile.slice(0, 4), mobile.slice(4, 7), mobile.slice(7)].filter(Boolean).join(" "));
}
