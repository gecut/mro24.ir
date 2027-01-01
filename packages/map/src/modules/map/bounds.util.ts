import { addressBounds } from "@repo/schema/customers/address-bounds";

import type { MapPlace } from "./shop-map.types";

const { lat: lats, lng: lngs } = addressBounds;

/** The south-west and the north-east corner of the map, longitude first. No tile outside is ever asked for. */
export const mapCorners: [[number, number], [number, number]] = [[lngs.minimum, lats.minimum], [lngs.maximum, lats.maximum]];

/** The map ends there: it would show the nearest place inside for a place that it does not have. */
export const isOnMap = ({ lat, lng }: MapPlace): boolean => (
  lat >= lats.minimum && lat <= lats.maximum && lng >= lngs.minimum && lng <= lngs.maximum
);
