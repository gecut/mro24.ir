"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";

import type { Tell } from "@/shared/lib";

import { logBrowserError } from "@/shared/lib/client";

import type { NeshanMap, NeshanMapOptions } from "./_neshan-map.adapter.client";
import type { AddressPosition } from "./address.schema";

/** Where the map opens for an address without a point. It is never saved as the point. */
export const firstPlace: AddressPosition = { lat: 35.7773, lng: 51.3691 };
/** A map that shows nothing by then does not come. */
const longestWaitMs = 15_000;
/** The middle rests this long before its address is asked for. */
const restMs = 450;

type OpenMap = (options: NeshanMapOptions) => NeshanMap;

export type AddressMapOptions = {
  key: string;
  /** Loads the map library. */
  load?: () => Promise<OpenMap>;
  /** The customer moved the map: the new point of the address. `isOwn`: it is the place where they are. */
  onPlace: (position: AddressPosition, isOwn: boolean) => void;
  /** The point of the address when the form opened. */
  position: AddressPosition | null;
  tell: Tell;
};

const loadNeshanMap = () => import("./_neshan-map.adapter.client").then((module) => module.openNeshanMap);

/**
 * The map of the address form, which opens with it: loading, then ready or failed. The point is the middle of the map, and
 * it is placed only when the customer moved the map or asked for the own place.
 */
export function useAddressMap({ key, load = loadNeshanMap, onPlace, position, tell }: AddressMapOptions) {
  const [status, setStatus] = useState<"failed" | "loading" | "ready">("loading");
  const [middle, setMiddle] = useState(position ?? firstPlace);
  const [isFinding, setFinding] = useState(false);
  const [container, setContainer] = useState<HTMLElement | null>(null);
  const map = useRef<NeshanMap | null>(null);
  const rest = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  /** The next rest of the map is the place where the customer is. */
  const isGoingHome = useRef(false);
  const isOpen = status !== "failed";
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
        onMove: (next) => {
          if (next.lat === last.lat && next.lng === last.lng) return;
          last = next;
          setMiddle(next);
          clearTimeout(rest.current);
          rest.current = setTimeout(() => {
            place(next, isGoingHome.current);
            isGoingHome.current = false;
          }, restMs);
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
      tell({ title: "مرورگر شما از موقعیت‌یاب پشتیبانی نمی‌کند.", tone: "warning" });

      return;
    }
    setFinding(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setFinding(false);
        isGoingHome.current = true;
        // The map reports its new middle, and that places the point.
        map.current?.goTo({ lat: coords.latitude, lng: coords.longitude });
      },
      () => {
        setFinding(false);
        tell({ title: "دسترسی به موقعیت مکانی رد شد یا در دسترس نیست.", tone: "danger" });
      },
      { enableHighAccuracy: true, timeout: 8_000 },
    );
  }

  return {
    findMe,
    isFinding,
    /** Give it to the box of the map; the map is drawn into it. */
    mapRef: setContainer,
    /** The point under the pin now. */
    middle,
    status,
    zoomIn: () => map.current?.zoomIn(),
    zoomOut: () => map.current?.zoomOut(),
  };
}
