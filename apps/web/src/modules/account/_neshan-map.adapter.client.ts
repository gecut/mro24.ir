import maplibre from "@neshan-maps-platform/maplibre-sdk";
import "@neshan-maps-platform/maplibre-sdk/style.css";

import type { AddressPosition } from "./address.schema";

const styleUrl = "https://static.neshan.org/sdk/maplibre/styles/light.json";
const zooms = { city: 11, street: 16 } as const;

export type NeshanMapOptions = {
  container: HTMLElement;
  key: string;
  /** The map cannot be shown. It is not called for a tile that is missing once the map stands. */
  onFail: (error: unknown) => void;
  /** The middle of the map moved, by hand or by a command. */
  onMove: (middle: AddressPosition) => void;
  onReady: () => void;
  /** The middle of the map at the start, and whether it is the point of an address or only a city. */
  start: AddressPosition & { isExact: boolean };
};

export type NeshanMap = {
  goTo: (place: AddressPosition) => void;
  remove: () => void;
  zoomIn: () => void;
  zoomOut: () => void;
};

/** Six decimals are a tenth of a metre, and the service keeps no more. */
const rounded = (value: number) => Number(value.toFixed(6));

/** The map of Neshan. This file brings the whole map library, so it is loaded only when somebody opens the map. */
export function openNeshanMap({ container, key, onFail, onMove, onReady, start }: NeshanMapOptions): NeshanMap {
  const map = new maplibre.Map({
    apiKey: key,
    center: [start.lng, start.lat],
    container,
    style: styleUrl,
    zoom: start.isExact ? zooms.street : zooms.city,
  });
  const size = new ResizeObserver(() => map.resize());
  let isReady = false;

  size.observe(container);
  map.on("load", () => {
    isReady = true;
    onReady();
  });
  map.on("error", ({ error }: { error: unknown }) => {
    if (!isReady) onFail(error);
  });
  map.on("moveend", () => {
    const { lat, lng } = map.getCenter();

    onMove({ lat: rounded(lat), lng: rounded(lng) });
  });
  map.on("click", ({ lngLat }: { lngLat: { lat: number; lng: number } }) => map.easeTo({ center: [lngLat.lng, lngLat.lat] }));

  return {
    goTo: ({ lat, lng }) => map.flyTo({ center: [lng, lat], zoom: zooms.street }),
    remove: () => {
      size.disconnect();
      map.remove();
    },
    zoomIn: () => map.zoomIn(),
    zoomOut: () => map.zoomOut(),
  };
}
