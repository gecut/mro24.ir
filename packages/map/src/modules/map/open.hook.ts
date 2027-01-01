"use client";

import { useEffect, useEffectEvent, useState } from "react";

import type { OpenShopMap, OpenShopMapOptions, ShopMap } from "./shop-map.types";

/** A map that shows nothing by then does not come. Long enough for the library on a slow mobile line. */
const longestWaitMs = 30_000;

export type UseShopMapOptions = Pick<OpenShopMapOptions, "key" | "onMove" | "onPick" | "start"> & {
  /** Loads the map library. */
  load?: () => Promise<OpenShopMap>;
  /** For the log of an app that keeps one of its browsers. The look follows `status`. */
  onFail?: (error: unknown) => void;
};

const loadNeshanMap = () => import("./_neshan.adapter").then(({ openNeshanMap }) => openNeshanMap);

/**
 * Opens one map in the box that gets `mapRef`, and closes it with the box. `start` counts when the map opens; whether
 * `onMove` and `onPick` are there counts then too, and what they do is always the newest. `map` is null until it is ready.
 */
export function useShopMap({ key, load = loadNeshanMap, onFail, onMove, onPick, start }: UseShopMapOptions) {
  const [status, setStatus] = useState<"failed" | "loading" | "ready">("loading");
  const [container, setContainer] = useState<HTMLElement | null>(null);
  const [map, setMap] = useState<null | ShopMap>(null);
  const hasFailed = status === "failed";
  const report = useEffectEvent((error: unknown) => onFail?.(error));
  const move = useEffectEvent((middle: Parameters<NonNullable<typeof onMove>>[0]) => onMove?.(middle));
  const pick = useEffectEvent((place: Parameters<NonNullable<typeof onPick>>[0]) => onPick?.(place));
  const opening = useEffectEvent(() => ({
    ...(onMove ? { onMove: move } : {}),
    ...(onPick ? { onPick: pick } : {}),
    start,
  }));

  useEffect(() => {
    if (hasFailed || container === null) return;
    let isCurrent = true;
    let opened: null | ShopMap = null;

    function fail(error: unknown) {
      if (!isCurrent) return;
      isCurrent = false;
      report(error);
      setStatus("failed");
    }

    const wait = setTimeout(() => fail(new Error("The map took too long")), longestWaitMs);

    load().then((openMap) => {
      if (!isCurrent) return;
      opened = openMap({
        ...opening(),
        container,
        key,
        onFail: fail,
        onReady: () => {
          clearTimeout(wait);
          if (!isCurrent) return;
          setMap(opened);
          setStatus("ready");
        },
      });
    }).catch(fail);

    return () => {
      isCurrent = false;
      clearTimeout(wait);
      opened?.remove();
      setMap(null);
    };
  }, [container, hasFailed, key, load]);

  return { map, mapRef: setContainer, status };
}
