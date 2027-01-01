"use client";

import { loadMapAhead } from "@repo/map";
import { useEffect } from "react";

/**
 * Loads the map library where the next press may open the map. `isNear`: the page itself is there, the map is one press away
 * and the shop has its key. On a page where few people open the map it stays false.
 */
export function useMapAhead(isNear: boolean, load: () => void = loadMapAhead): void {
  useEffect(() => {
    if (isNear) load();
  }, [isNear, load]);
}
