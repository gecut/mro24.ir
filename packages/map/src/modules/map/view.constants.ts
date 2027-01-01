import type { MapPlace } from "./shop-map.types";

/** Where a map opens that has no place of its own yet. It is never saved as a place. */
export const cityPlace: MapPlace = { lat: 35.7773, lng: 51.3691 };

export const mapZooms = { city: 11, street: 16 } as const;
