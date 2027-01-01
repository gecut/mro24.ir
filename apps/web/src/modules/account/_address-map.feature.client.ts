"use client";

import { isOnMap, type MapPlace, mapZooms, type OpenShopMap, useShopMap } from "@repo/map";
import { useEffect, useRef, useState } from "react";

import type { Tell } from "@/shared/lib";

import { logBrowserError } from "@/shared/lib/client";

import type { AddressPosition } from "./address.schema";

import { firstPlace } from "./_address.constants";
import { findOwnPlace, type NoPlaceReason } from "./_own-place.service.client";

/** The middle rests this long before its address is asked for. */
const restMs = 450;

const byHand = "نشانی را روی نقشه انتخاب کنید.";

/** What the customer can do about it, for each reason. */
const noPlaceTexts: Record<NoPlaceReason, { description: string; title: string }> = {
  closed: { description: byHand, title: "موقعیت‌یاب در این صفحه فعال نیست." },
  insecure: { description: "سایت را با https باز کنید یا نشانی را روی نقشه انتخاب کنید.", title: "موقعیت‌یاب فقط در اتصال امن کار می‌کند." },
  off: { description: "موقعیت مکانی (GPS) دستگاه و دسترسی مرورگر به آن را روشن کنید و دوباره بزنید.", title: "دستگاه شما موقعیت را به مرورگر نمی‌دهد." },
  refused: { description: "در تنظیمات مرورگر برای این سایت، «موقعیت مکانی» را مجاز کنید و صفحه را دوباره باز کنید.", title: "دسترسی این سایت به موقعیت مکانی بسته است." },
  unknown: { description: `GPS را روشن کنید و دوباره بزنید، یا ${byHand}`, title: "موقعیت شما پیدا نشد." },
  unsupported: { description: byHand, title: "مرورگر شما از موقعیت‌یاب پشتیبانی نمی‌کند." },
};

export type AddressMapOptions = {
  key: string;
  /** Loads the map library. */
  load?: () => Promise<OpenShopMap>;
  /** The customer moved the map: the new point of the address. `isOwn`: it is the place where they are. */
  onPlace: (position: AddressPosition, isOwn: boolean) => void;
  /** The point of the address when the form opened. */
  position: AddressPosition | null;
  tell: Tell;
};

function reportFailure(error: unknown) {
  logBrowserError({ component: "address-map", event: "web.map.open_failed" }, error, "The map did not open; the address is written by hand");
}

/**
 * The map of the address form, which opens with it: loading, then ready or failed. The point is the middle of the map, and
 * it is placed only when the customer moved the map or asked for the own place.
 */
export function useAddressMap({ key, load, onPlace, position, tell }: AddressMapOptions) {
  const [start] = useState(() => ({ ...(position ?? firstPlace), zoom: position === null ? mapZooms.city : mapZooms.street }));
  const [middle, setMiddle] = useState<AddressPosition>({ lat: start.lat, lng: start.lng });
  const [isFinding, setFinding] = useState(false);
  const last = useRef<AddressPosition>(start);
  const rest = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  /** The next rest of the map is the place where the customer is. */
  const isGoingHome = useRef(false);
  const { map, mapRef, status } = useShopMap({ key, load, onFail: reportFailure, onMove: follow, start });

  useEffect(() => () => clearTimeout(rest.current), []);

  /** A map that only changed its size reports the same middle. */
  function follow(next: MapPlace) {
    if (next.lat === last.current.lat && next.lng === last.current.lng) return;
    last.current = next;
    setMiddle(next);
    clearTimeout(rest.current);
    rest.current = setTimeout(() => {
      onPlace(next, isGoingHome.current);
      isGoingHome.current = false;
    }, restMs);
  }

  async function findMe() {
    if (isFinding || map === null) return;
    setFinding(true);
    const answer = await findOwnPlace();

    setFinding(false);
    if ("reason" in answer) {
      tell({ ...noPlaceTexts[answer.reason], tone: "warning" });

      return;
    }
    if (!isOnMap(answer.position)) {
      tell({ title: "موقعیت شما بیرون از محدوده‌ی نقشه است. نشانی را روی نقشه انتخاب کنید.", tone: "warning" });

      return;
    }
    isGoingHome.current = true;
    // The map reports its new middle, and that places the point.
    map.goTo(answer.position, mapZooms.street);
  }

  return {
    findMe: () => void findMe(),
    isFinding,
    /** Give it to the box of the map; the map is drawn into it. */
    mapRef,
    /** The point under the pin now. */
    middle,
    status,
    zoomIn: () => map?.zoomIn(),
    zoomOut: () => map?.zoomOut(),
  };
}
