"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { Skeleton, toast } from "@heroui/react";
import {
  GpsIcon,
  MapPointBoldIcon,
} from "@/components/features/address/MapPinIcons";
import type { MapCoordinates } from "@/components/features/address/NeshanMapView";
import { reverseGeocodeLocation } from "@/services/neshan.service";

const DynamicNeshanMapView = dynamic(
  () =>
    import("@/components/features/address/NeshanMapView").then(
      (mod) => mod.NeshanMapView,
    ),
  {
    ssr: false,
    loading: () => <Skeleton className="h-full w-full rounded-2xl" />,
  },
);

export interface ResolvedMapAddress {
  city: string;
  fullAddress: string;
  lat: number;
  lng: number;
}

interface AddressMapPickerProps {
  initialCenter?: MapCoordinates;
  onAddressResolved: (address: ResolvedMapAddress) => void;
  heightClassName?: string;
  autoResolveInitial?: boolean;
}

const DEFAULT_TEHRAN_CENTER: MapCoordinates = {
  lat: 35.7773,
  lng: 51.3691,
};

export function AddressMapPicker({
  initialCenter = DEFAULT_TEHRAN_CENTER,
  onAddressResolved,
  heightClassName = "h-48 sm:h-56",
  autoResolveInitial = true,
}: AddressMapPickerProps) {
  const [coords, setCoords] = useState<MapCoordinates>(initialCenter);
  const [resolvedAddress, setResolvedAddress] = useState<string>("");
  const [isLoadingAddress, setIsLoadingAddress] = useState(autoResolveInitial);
  const [isLocating, setIsLocating] = useState(false);

  const mapControlsRef = useRef<{
    flyTo: (coords: MapCoordinates, zoom?: number) => void;
    zoomIn: () => void;
    zoomOut: () => void;
  } | null>(null);
  const onAddressResolvedRef = useRef(onAddressResolved);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    onAddressResolvedRef.current = onAddressResolved;
  }, [onAddressResolved]);

  const fetchAddress = useCallback(
    async (target: MapCoordinates, notifySuccess = false) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      setIsLoadingAddress(true);

      try {
        const result = await reverseGeocodeLocation(
          target.lat,
          target.lng,
          controller.signal,
        );
        setResolvedAddress(result.formattedAddress);
        onAddressResolvedRef.current({
          city: result.city,
          fullAddress: result.formattedAddress,
          lat: result.lat,
          lng: result.lng,
        });
        if (notifySuccess) {
          toast.success("موقعیت روی نقشه ثبت شد", {
            description: result.formattedAddress,
          });
        }
      } catch (error) {
        if ((error as Error).name === "AbortError") return;
        toast.danger("دریافت آدرس از نقشه ناموفق بود", {
          description:
            error instanceof Error
              ? error.message
              : "لطفاً دوباره تلاش کنید.",
        });
      } finally {
        if (abortRef.current === controller) {
          setIsLoadingAddress(false);
        }
      }
    },
    [],
  );

  const initialLat = initialCenter.lat;
  const initialLng = initialCenter.lng;

  useEffect(() => {
    if (!autoResolveInitial) {
      return () => {
        abortRef.current?.abort();
        if (debounceTimerRef.current) {
          clearTimeout(debounceTimerRef.current);
        }
      };
    }

    const controller = new AbortController();
    abortRef.current = controller;

    reverseGeocodeLocation(initialLat, initialLng, controller.signal)
      .then((result) => {
        setResolvedAddress(result.formattedAddress);
        onAddressResolvedRef.current({
          city: result.city,
          fullAddress: result.formattedAddress,
          lat: result.lat,
          lng: result.lng,
        });
      })
      .catch((error: unknown) => {
        if (error instanceof Error && error.name === "AbortError") return;
        toast.danger("دریافت آدرس از نقشه ناموفق بود", {
          description:
            error instanceof Error
              ? error.message
              : "لطفاً دوباره تلاش کنید.",
        });
      })
      .finally(() => {
        if (abortRef.current === controller) {
          setIsLoadingAddress(false);
        }
      });

    return () => {
      controller.abort();
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, [autoResolveInitial, initialLat, initialLng]);

  const handleCenterChange = useCallback(
    (nextCoords: MapCoordinates) => {
      setCoords(nextCoords);
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
      debounceTimerRef.current = setTimeout(() => {
        void fetchAddress(nextCoords);
      }, 450);
    },
    [fetchAddress],
  );

  const handleUseCurrentLocation = () => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      toast.warning("مرورگر شما از موقعیت‌یاب پشتیبانی نمی‌کند.");
      return;
    }

    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const nextCoords = {
          lat: Number(position.coords.latitude.toFixed(6)),
          lng: Number(position.coords.longitude.toFixed(6)),
        };
        setIsLocating(false);
        setCoords(nextCoords);
        mapControlsRef.current?.flyTo(nextCoords, 16);
        void fetchAddress(nextCoords, true);
      },
      () => {
        setIsLocating(false);
        toast.danger("دسترسی به موقعیت مکانی رد شد یا در دسترس نیست.");
      },
      { enableHighAccuracy: true, timeout: 8000 },
    );
  };

  return (
    <div className="space-y-2">
      <div
        className={`relative w-full overflow-hidden rounded-2xl bg-default/40 ${heightClassName}`}
      >
        <DynamicNeshanMapView
          center={coords}
          zoom={15}
          onCenterChange={handleCenterChange}
          onMapReady={(controls) => {
            mapControlsRef.current = controls;
          }}
        />

        {/* پین ثابت وسط نقشه */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 z-10 -translate-x-1/2 -translate-y-full"
        >
          <MapPointBoldIcon className="size-9 text-primary drop-shadow-md" />
          <span className="mx-auto -mt-1 block h-1.5 w-3.5 rounded-full bg-black/30 blur-[1px]" />
        </div>

        {/* کنترل‌های زوم و موقعیت فعلی */}
        <div className="absolute left-2.5 top-2.5 z-10 flex flex-col gap-1.5">
          <button
            type="button"
            onClick={() => mapControlsRef.current?.zoomIn()}
            aria-label="بزرگ‌نمایی نقشه"
            className="flex size-8 cursor-pointer items-center justify-center rounded-lg bg-background/95 text-base font-black text-foreground shadow-sm transition-colors hover:bg-background"
          >
            +
          </button>
          <button
            type="button"
            onClick={() => mapControlsRef.current?.zoomOut()}
            aria-label="کوچک‌نمایی نقشه"
            className="flex size-8 cursor-pointer items-center justify-center rounded-lg bg-background/95 text-base font-black text-foreground shadow-sm transition-colors hover:bg-background"
          >
            −
          </button>
        </div>

        <button
          type="button"
          onClick={handleUseCurrentLocation}
          disabled={isLocating}
          aria-label="یافتن موقعیت فعلی من"
          className="absolute right-2.5 top-2.5 z-10 inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg bg-background/95 px-2.5 text-[11px] font-bold text-foreground shadow-sm transition-colors hover:bg-primary hover:text-primary-foreground disabled:opacity-60"
        >
          <GpsIcon className="size-3.5 shrink-0" />
          <span>{isLocating ? "در حال یافتن..." : "موقعیت من"}</span>
        </button>
      </div>

      <div className="flex items-center justify-between gap-2 rounded-lg bg-background px-3 py-2 text-[11px]">
        <div className="min-w-0 flex-1">
          <p className="font-bold text-muted">
            {isLoadingAddress
              ? "در حال دریافت نشانی از نشان..."
              : "نشانی انتخاب‌شده روی نقشه:"}
          </p>
          <p className="mt-0.5 line-clamp-1 font-extrabold text-foreground">
            {resolvedAddress || "نقشه را جابه‌جا یا لمس کنید"}
          </p>
        </div>
        <span
          dir="ltr"
          className="shrink-0 rounded-lg bg-default/40 px-2 py-1 text-[10px] font-bold text-muted tabular-nums"
        >
          {coords.lat.toFixed(4)}, {coords.lng.toFixed(4)}
        </span>
      </div>
    </div>
  );
}
