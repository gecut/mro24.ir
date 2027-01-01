import { cn } from "@heroui/styles";

import { formatNumber } from "@/shared/lib";

import { TomanIcon } from "./toman-icon.comp";

export type PriceProps = {
  /** In Toman. */
  amount: number;
  className?: string;
  iconClassName?: string;
  /** A sign before the number, such as the minus of a discount. */
  prefix?: string;
};

export function Price({ amount, className = "", iconClassName, prefix }: PriceProps) {
  return (
    <span className={`inline-flex items-center gap-1 tabular-nums ${className}`}>
      {prefix ? <span>{prefix}</span> : null}
      <span>{formatNumber(amount)}</span>
      <span className="sr-only">تومان</span>
      <TomanIcon className={cn("size-4 mb-1", iconClassName)} />
    </span>
  );
}
