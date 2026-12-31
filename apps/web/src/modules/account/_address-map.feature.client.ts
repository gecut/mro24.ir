"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";

import { logBrowserError } from "@/shared/lib/client";

import type { NeshanMap, NeshanMapOptions } from "./_neshan-map.adapter.client";
import type { AddressPosition } from "./address.schema";

/** The middle of Tehran: where the map opens for an address without a point. It is never saved as the point. */
const firstPlace: AddressPosition = { lat: 35.7, lng: 51.39 };
/** A map that shows nothing by then does not come. */
const longestWaitMs = 15_000;
/** The middle rests this long before its address is asked for. */
const restMs = 450;

type OpenMap = (options: NeshanMapOptions) => NeshanMap;

export type AddressMapOptions = {
  key: string;
  /** Loads the map library. */
  load?: () => Promise<OpenMap>;
  /** The customer moved the map: the new point of the address. */
  onPlace: (position: AddressPosition) => void;
  position: AddressPosition | null;
};

const loadNeshanMap = () => import("./_neshan-map.adapter.client").then((module) => module.openNeshanMap);

/**
 * The map of the address form: closed until somebody opens it, then loading, then ready or failed. The point is the middle
 * of the map, and it is placed only when the customer moved the map or asked for the own place.
 */
export function useAddressMap({ key, load = loadNeshanMap, onPlace, position }: AddressMapOptions) {
  const [status, setStatus] = useState<"closed" | "failed" | "loading" | "ready">("closed");
  const [isFinding, setFinding] = useState(false);
  const [notice, setNotice] = useState<null | string>(null);
  const [container, setContainer] = useState<HTMLElement | null>(null);
  const map = useRef<NeshanMap | null>(null);
  const rest = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const isOpen = status === "loading" || status === "ready";
  const start = useEffectEvent(() => ({ ...(position ?? firstPlace), isExact: position !== null }));
  const place = useEffectEvent(onPlace);

  useEffect(() => {
    if (!isOpen || container === null) return;
    let isCurrent = true;
    const opening = start();
    let last: AddressPosition = opening;

    function fail(error: unknown) {
      if (!isCurrent) return;
      logBrowserError({ component: "address-map", event: "web.map.open_failed" }, error, "The map did not open; the address is written by hand");
      setStatus("failed");
    }

    const wait = setTimeout(() => fail(new Error("The map took too long")), longestWaitMs);

    load().then((openMap) => {
      if (!isCurrent) return;
      map.current = openMap({
        container,
        key,
        onFail: fail,
        onMove: (middle) => {
          if (middle.lat === last.lat && middle.lng === last.lng) return;
          last = middle;
          clearTimeout(rest.current);
          rest.current = setTimeout(() => place(middle), restMs);
        },
        onReady: () => {
          clearTimeout(wait);
          if (isCurrent) setStatus("ready");
        },
        start: opening,
      });
    }).catch(fail);

    return () => {
      isCurrent = false;
      clearTimeout(wait);
      clearTimeout(rest.current);
      map.current?.remove();
      map.current = null;
    };
  }, [container, isOpen, key, load]);

  function findMe() {
    if (isFinding) return;
    if (!("geolocation" in navigator)) {
      setNotice("این مرورگر موقعیت شما را نمی‌دهد. نقشه را جابه‌جا کنید.");

      return;
    }
    setNotice(null);
    setFinding(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setFinding(false);
        // The map reports its new middle, and that places the point.
        map.current?.goTo({ lat: coords.latitude, lng: coords.longitude });
      },
      () => {
        setFinding(false);
        setNotice("موقعیت شما پیدا نشد. دسترسی مرورگر را بررسی کنید یا نقشه را جابه‌جا کنید.");
      },
      { enableHighAccuracy: true, timeout: 8_000 },
    );
  }

  return {
    findMe,
    isFinding,
    /** Give it to the box of the map; the map is drawn into it. */
    mapRef: setContainer,
    /** Why the own place was not found. */
    notice,
    open: () => setStatus("loading"),
    status,
    zoomIn: () => map.current?.zoomIn(),
    zoomOut: () => map.current?.zoomOut(),
  };
}
