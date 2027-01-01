import { formatJalali } from "@nexload-sdk/persian/date";

/** The day an article was published, in numbers: «۱۴۰۵/۰۹/۱۱». Empty without a day. */
export function articleDate(publishedAt: null | string): string {
  return formatJalali(publishedAt, { format: "short" }) ?? "";
}
