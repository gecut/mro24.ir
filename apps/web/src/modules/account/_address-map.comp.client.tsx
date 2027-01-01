"use client";

import { Skeleton } from "@heroui/react";
import { Gps, MapPoint } from "@solar-icons/react-perf/category/map/Bold";
import { match } from "ts-pattern";

import { showToast } from "@/shared/ui";

import type { AddressForm } from "./address-form.feature.client";

import { useAddressMap } from "./_address-map.feature.client";

export type AddressMapProps = { form: AddressForm; mapKey: string };

const zoomClass =
  "flex size-8 cursor-pointer items-center justify-center rounded-lg bg-background/95 text-base font-black text-foreground shadow-sm transition-colors hover:bg-background";

/** The point of an address on the map, with the address of the point under the pin. */
export function AddressMap({ form, mapKey }: AddressMapProps) {
  const { findMe, isFinding, mapRef, middle, status, zoomIn, zoomOut } = useAddressMap({
    key: mapKey,
    onPlace: form.place,
    position: form.position,
    tell: showToast,
  });

  return (
    <div className="space-y-2">
      <div className="relative h-48 w-full overflow-hidden rounded-2xl bg-default/40 sm:h-56">
        {match(status)
          .with("failed", () => (
            <div className="flex h-full w-full items-center justify-center bg-default/40 px-4 text-center text-xs font-bold text-muted">
              نقشه باز نشد. نشانی را در فرم زیر بنویسید.
            </div>
          ))
          .with("loading", "ready", () => (
            <>
              {/* The library draws left to right. Its styles take `position` away from the box, so only a size of its own holds. */}
              <div className="shop-map h-full w-full" dir="ltr" ref={mapRef} />
              {status === "loading" ? <Skeleton className="absolute inset-0 h-full w-full rounded-2xl" /> : null}

              <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/2 z-10 -translate-x-1/2 -translate-y-full">
                <MapPoint className="size-9 text-primary drop-shadow-md" />
                <span className="mx-auto -mt-1 block h-1.5 w-3.5 rounded-full bg-black/30 blur-[1px]" />
              </div>

              <div className="absolute left-2.5 top-2.5 z-10 flex flex-col gap-1.5">
                <button aria-label="بزرگ‌نمایی نقشه" className={zoomClass} onClick={zoomIn} type="button">
                  +
                </button>
                <button aria-label="کوچک‌نمایی نقشه" className={zoomClass} onClick={zoomOut} type="button">
                  −
                </button>
              </div>

              <button
                aria-label="یافتن موقعیت فعلی من"
                className="absolute right-2.5 top-2.5 z-10 inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg bg-background/95 px-2.5 text-[11px] font-bold text-foreground shadow-sm transition-colors hover:bg-primary hover:text-primary-foreground disabled:opacity-60"
                disabled={isFinding || status !== "ready"}
                onClick={findMe}
                type="button"
              >
                <Gps className="size-3.5 shrink-0" />
                <span>{isFinding ? "در حال یافتن..." : "موقعیت من"}</span>
              </button>
            </>
          ))
          .exhaustive()}
      </div>

      <div className="flex items-center justify-between gap-2 rounded-lg bg-background px-3 py-2 text-[11px]">
        <div className="min-w-0 flex-1">
          <p className="font-bold text-muted">{form.isLocating ? "در حال دریافت نشانی از نشان..." : "نشانی انتخاب‌شده روی نقشه:"}</p>
          <p className="mt-0.5 line-clamp-1 font-extrabold text-foreground">{form.located ?? "نقشه را جابه‌جا یا لمس کنید"}</p>
        </div>
        <span className="shrink-0 rounded-lg bg-default/40 px-2 py-1 text-[10px] font-bold text-muted tabular-nums" dir="ltr">
          {middle.lat.toFixed(4)}, {middle.lng.toFixed(4)}
        </span>
      </div>
    </div>
  );
}
