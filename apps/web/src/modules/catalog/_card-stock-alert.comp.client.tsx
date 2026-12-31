"use client";

import { Button } from "@heroui/react";
import { Bell, BellOff } from "@solar-icons/react-perf/category/notifications/Linear";
import { useRouter } from "next/navigation";
import { useRef } from "react";
import { match, P } from "ts-pattern";

import { StatusRegion } from "@/shared/ui";

import type { PurchaseVariant } from "./_purchase-state.util";

import { useStockAlert } from "./stock-alert.feature.client";

type CardStockAlertProps = { className: string; productTitle: string; variantId: PurchaseVariant["id"] };

/** «موجود شد خبر بده!» in the place of the add button of a sold-out product. The words around it are on its quick view. */
export function CardStockAlert({ className, productTitle, variantId }: CardStockAlertProps) {
  const boxRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const { explanation, isPending, notice, press, view } = useStockAlert(variantId, {
    onInStock: () => {
      boxRef.current?.focus();
      router.refresh();
    },
    onOfferGone: () => boxRef.current?.focus(),
  });
  const label = match(view)
    .with(P.union("checking", "idle"), () => "موجود شد خبر بده!")
    .with("failed", () => "تلاش دوباره")
    .with("not-offered", () => "ناموجود")
    .with("waiting", () => "خبرت می‌کنیم!")
    .exhaustive();
  const Icon = view === "waiting" ? BellOff : Bell;

  return (
    <div ref={boxRef} className="grid gap-2 outline-none" tabIndex={-1}>
      {view === "not-offered" ? (
        <p className="type-caption text-muted text-center">{explanation}</p>
      ) : (
        <Button
          aria-label={`${view === "waiting" ? "لغو خبر موجود شدن" : label} ${productTitle}`}
          className={className}
          isPending={isPending}
          onPress={press}
          variant={view === "waiting" ? "primary" : "secondary"}
        >
          <Icon aria-hidden="true" className="size-4 shrink-0" />
          <span className="type-label truncate">{label}</span>
        </Button>
      )}
      <StatusRegion className="empty:hidden" message={notice} />
    </div>
  );
}
