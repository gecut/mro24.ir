import { formatNumber } from "@/shared/lib";

type CardBadgeProps = { discountPercent: null | number; isAvailable: boolean };

const badgeClass = "pointer-events-none absolute end-0 top-0 z-10 flex min-h-6 flex-col items-center justify-center rounded-xl bg-red-600 pt-0.75 text-[9px] leading-none sm:min-h-7 sm:text-[10px]";

/** On the photo of a product: sold out, else what a sale takes off. */
export function CardBadge({ discountPercent, isAvailable }: CardBadgeProps) {
  if (!isAvailable) return <span className={`${badgeClass} px-2 font-bold text-secondary-foreground sm:px-2.5`}>ناموجود</span>;
  if (discountPercent === null) return null;

  return (
    <span className={`${badgeClass} min-w-7 px-1.5 font-black text-primary-foreground sm:min-w-8 sm:px-2`}>
      {formatNumber(discountPercent)}٪
    </span>
  );
}
