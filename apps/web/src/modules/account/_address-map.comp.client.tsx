"use client";

import { Button } from "@heroui/react";
import { cn } from "@heroui/styles";
import { Gps, MapPoint, MapPointAdd } from "@solar-icons/react-perf/category/map/Linear";
import { match } from "ts-pattern";

import { StatusMessage, StatusRegion, TextButton } from "@/shared/ui";

import type { AccountAddressForm } from "./address-form.feature.client";

import { useAddressMap } from "./_address-map.feature.client";

export type AddressMapProps = { className?: string; mapKey: string; point: AccountAddressForm["map"] };

const controlClass = "bg-surface text-foreground rounded-soft h-control-sm min-w-control-sm min-h-0 px-2.5";

/** The point of an address on the map. It helps to write the address; without it the form is just as complete. */
export function AddressMap({ className, mapKey, point }: AddressMapProps) {
  const { findMe, isFinding, mapRef, notice, open, status, zoomIn, zoomOut } = useAddressMap({
    key: mapKey,
    onPlace: (position) => void point.place(position),
    position: point.position,
  });

  const box = (
    <div className="grid gap-2">
      <div className="bg-accent/5 rounded-card relative isolate h-56 overflow-hidden">
        {/* The library draws left to right; its box fills this one. */}
        <div ref={mapRef} className="absolute inset-0" dir="ltr" />
        {status === "loading" ? (
          <p className="type-caption text-muted absolute inset-0 grid place-items-center" role="status">در حال باز کردن نقشه…</p>
        ) : (
          <>
            <span aria-hidden="true" className="text-accent pointer-events-none absolute inset-x-0 bottom-1/2 z-10 grid place-items-center">
              <MapPoint className="size-9" />
            </span>
            <div className="absolute inset-x-2.5 top-2.5 z-10 flex items-start justify-between gap-2">
              <Button className={cn(controlClass, "type-label")} isPending={isFinding} onPress={findMe} type="button" variant="ghost">
                <Gps aria-hidden="true" className="size-4" />
                {isFinding ? "در حال یافتن…" : "موقعیت من"}
              </Button>
              <div className="grid gap-1.5">
                <Button aria-label="نزدیک‌تر" className={controlClass} onPress={zoomIn} type="button" variant="ghost">+</Button>
                <Button aria-label="دورتر" className={controlClass} onPress={zoomOut} type="button" variant="ghost">−</Button>
              </div>
            </div>
          </>
        )}
      </div>
      <div className="flex min-h-control-sm flex-wrap items-center justify-between gap-x-3">
        <p className="type-caption text-muted" role="status">
          {point.isLocating
            ? "در حال خواندن نشانی این نقطه…"
            : point.position === null
              ? "نقشه را جابه‌جا کنید تا نشان روی محل شما بایستد."
              : "نقطه ثبت شد. نشانی زیر را بخوانید و کامل کنید."}
        </p>
        {point.position === null ? null : (
          <TextButton className="type-caption text-muted min-h-control-sm cursor-pointer font-semibold" onPress={point.clear} type="button">
            حذف نقطه
          </TextButton>
        )}
      </div>
      <StatusRegion message={notice === null ? null : { text: notice, tone: "warning" }} />
    </div>
  );

  return (
    <div className={className}>
      {match(status)
        .with("closed", () => (
          <Button className="w-full" onPress={open} type="button" variant="secondary">
            <MapPointAdd aria-hidden="true" className="size-4.5" />
            {point.position === null ? "انتخاب روی نقشه (اختیاری)" : "تغییر نقطه روی نقشه"}
          </Button>
        ))
        .with("loading", "ready", () => box)
        .with("failed", () => (
          <StatusMessage tone="warning">نقشه باز نشد. نشانی را در فرم زیر بنویسید؛ ثبت آن به نقشه نیاز ندارد.</StatusMessage>
        ))
        .exhaustive()}
    </div>
  );
}
