"use client";

import { createContext, type ReactNode, use } from "react";

const MapKeyContext = createContext<null | string>(null);

type MapKeyProviderProps = { children: ReactNode; mapKey: null | string };

/** Gives every map of the panel the web key of Neshan, however deep it stands. */
export function MapKeyProvider({ children, mapKey }: MapKeyProviderProps) {
  return <MapKeyContext value={mapKey}>{children}</MapKeyContext>;
}

/** The web key of Neshan, or null when this shop has none: then no map is offered. */
export const useMapKey = () => use(MapKeyContext);
