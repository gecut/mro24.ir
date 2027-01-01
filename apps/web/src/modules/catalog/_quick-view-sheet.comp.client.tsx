"use client";

import { Button, Skeleton } from "@heroui/react";
import { match } from "ts-pattern";

import { BottomSheet, showToast } from "@/shared/ui";

import type { QuickViewTarget } from "./_quick-view-overlay.util";

import { QuickViewBody, QuickViewFooter } from "./_quick-view-body.comp.client";
import { useProductPurchase } from "./product-purchase.feature.client";
import { useQuickView } from "./quick-view.feature.client";

export type QuickViewSheetProps = {
  isOpen: boolean;
  onClose: () => void;
  product: QuickViewTarget;
};

const footerClassName =
  "flex-col items-stretch bg-background px-5 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:px-6 sm:pb-[max(1.5rem,env(safe-area-inset-bottom))] md:px-6 md:pt-3 md:pb-6";

/** As high as the photo and the facts of a product, so that nothing moves when they come. */
function AwaitedBody() {
  return (
    <div aria-busy="true" aria-label="در حال بارگذاری محصول" className="flex w-full flex-col items-center gap-3" role="status">
      <Skeleton className="h-52 w-full rounded-[20px] sm:h-60 sm:rounded-lg" />
      <div className="grid w-full grid-cols-2 gap-2 sm:gap-2.5">
        {Array.from({ length: 4 }, (_, index) => <Skeleton key={index} className="h-14 rounded-[20px] sm:h-13.25 sm:rounded-lg" />)}
      </div>
    </div>
  );
}

/** As high as the price and the button that buys. */
function AwaitedFooter() {
  return (
    <div aria-hidden="true" className="flex flex-col items-stretch gap-2.5">
      <Skeleton className="h-11 w-full rounded-[20px] sm:h-13 sm:rounded-lg" />
      <Skeleton className="h-11 w-full rounded-lg" />
    </div>
  );
}

/**
 * The product sheet over any page. It opens at once, and the product comes with its prices and stock of now. One sheet holds
 * every state: another one for the product would leave the screen and come in a second time.
 */
export function QuickViewSheet({ isOpen, onClose, product: { slug, title } }: QuickViewSheetProps) {
  const { retry, view } = useQuickView(isOpen ? slug : null);
  const purchase = useProductPurchase(view.kind === "ready" ? view.product : null, { tell: showToast });

  const { body, footer } = match(view)
    .with({ kind: "ready" }, ({ product }) => ({
      body: <QuickViewBody key={String(product.id)} product={product} purchase={purchase} />,
      footer: purchase ? <QuickViewFooter product={product} purchase={purchase} /> : null,
    }))
    .with({ kind: "loading" }, () => ({ body: <AwaitedBody />, footer: <AwaitedFooter /> }))
    .with({ kind: "gone" }, () => ({
      body: <p className="py-6 text-center text-xs font-bold text-foreground" role="alert">این محصول دیگر در فروشگاه نیست.</p>,
      footer: null,
    }))
    .with({ kind: "failed" }, () => ({
      body: (
        <div className="flex flex-col items-center gap-3 py-6 text-center">
          <p className="text-xs font-bold text-foreground" role="alert">اطلاعات محصول بارگذاری نشد.</p>
          <Button className="rounded-lg px-5 py-2 text-xs font-bold" onPress={retry} size="sm" variant="primary">تلاش دوباره</Button>
        </div>
      ),
      footer: null,
    }))
    .exhaustive();

  return (
    <BottomSheet
      closeAriaLabel="بستن مشخصات محصول"
      footer={footer}
      footerClassName={footerClassName}
      isOpen={isOpen}
      onOpenChange={(isNowOpen) => {
        if (!isNowOpen) onClose();
      }}
      size="md"
      title={title}
    >
      {body}
    </BottomSheet>
  );
}
