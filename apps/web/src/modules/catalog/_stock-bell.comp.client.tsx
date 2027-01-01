"use client";

import { BellToggle, type BellToggleSize, showToast } from "@/shared/ui";

import type { SoldProduct } from "./awaited.types";

import { useStockAlert } from "./stock-alert.feature.client";

export const bellLabels = { offLabel: "موجود شد خبر بده!", onLabel: "خبرت می‌کنیم!" };

type StockBellProps = {
  className?: string;
  radius: number;
  size: BellToggleSize;
  variantId: SoldProduct["variants"][number]["id"];
};

/** In the place of the button of a sold-out variant: asks for a message when it is back. */
export function StockBell({ variantId, ...look }: StockBellProps) {
  const { isOn, press } = useStockAlert(variantId, { tell: showToast });

  return <BellToggle {...bellLabels} {...look} onPress={press} pressed={isOn} />;
}
