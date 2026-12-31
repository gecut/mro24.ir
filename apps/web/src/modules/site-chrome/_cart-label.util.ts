import { formatNumber } from "@/shared/lib";

/** The accessible name of a link to the cart; the count on it is only decoration. */
export function formatCartLabel(itemCount: number): string {
  return itemCount > 0 ? `مشاهده سبد خرید (${formatNumber(itemCount)} کالا)` : "مشاهده سبد خرید";
}
