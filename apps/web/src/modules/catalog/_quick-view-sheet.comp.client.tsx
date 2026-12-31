"use client";

import { Button, Skeleton } from "@heroui/react";
import { match } from "ts-pattern";

import { BottomSheet } from "@/shared/ui";

import type { QuickViewTarget } from "./_quick-view-overlay.util";

import { QuickViewBody } from "./_quick-view-body.comp.client";
import { useQuickView } from "./quick-view.feature.client";

export type QuickViewSheetProps = {
  isOpen: boolean;
  onClose: () => void;
  product: QuickViewTarget;
};

/** The product sheet over any page. It opens at once, and the product comes with its prices and stock of now. */
export function QuickViewSheet({ isOpen, onClose, product: { slug, title } }: QuickViewSheetProps) {
  const { retry, view } = useQuickView(isOpen ? slug : null);
  const sheet = {
    closeAriaLabel: "بستن مشخصات محصول",
    isOpen,
    onOpenChange: (isNowOpen: boolean) => {
      if (!isNowOpen) onClose();
    },
    size: "md" as const,
    title,
  };

  return match(view)
    .with({ kind: "ready" }, ({ product }) => <QuickViewBody key={String(product.id)} product={product} sheet={sheet} />)
    .with({ kind: "loading" }, () => (
      <BottomSheet {...sheet}>
        <div aria-busy="true" aria-label="در حال بارگذاری محصول" className="flex w-full flex-col items-center gap-3" role="status">
          <Skeleton className="h-52 w-full rounded-[20px] sm:h-60 sm:rounded-lg" />
          <div className="grid w-full grid-cols-2 gap-2 sm:gap-2.5">
            {Array.from({ length: 4 }, (_, index) => <Skeleton key={index} className="h-14 rounded-[20px] sm:rounded-lg" />)}
          </div>
          <Skeleton className="h-12 w-full rounded-[20px] sm:rounded-lg" />
          <Skeleton className="h-11 w-full rounded-lg" />
        </div>
      </BottomSheet>
    ))
    .with({ kind: "gone" }, () => (
      <BottomSheet {...sheet}>
        <p className="py-6 text-center text-xs font-bold text-foreground" role="alert">این محصول دیگر در فروشگاه نیست.</p>
      </BottomSheet>
    ))
    .with({ kind: "failed" }, () => (
      <BottomSheet {...sheet}>
        <div className="flex flex-col items-center gap-3 py-6 text-center">
          <p className="text-xs font-bold text-foreground" role="alert">اطلاعات محصول بارگذاری نشد.</p>
          <Button className="rounded-lg px-5 py-2 text-xs font-bold" onPress={retry} size="sm" variant="primary">تلاش دوباره</Button>
        </div>
      </BottomSheet>
    ))
    .exhaustive();
}
