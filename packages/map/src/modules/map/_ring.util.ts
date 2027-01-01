import { courierRadiusKm } from "@repo/schema/checkout/courier-radius";
import { haversineKm } from "@repo/schema/checkout/distance";

import type { MapPlace, MapRing } from "./shop-map.types";

const corners = 96;
const earthRadiusKm = 6371;

const radians = (degrees: number) => (degrees * Math.PI) / 180;
const degrees = (angle: number) => (angle * 180) / Math.PI;

/** The place in this direction (0 is north, 90 is east) and distance, on the same globe that `haversineKm` measures. */
export function placeAt(from: MapPlace, bearing: number, distanceKm: number): MapPlace {
  const turn = radians(bearing);
  const arc = distanceKm / earthRadiusKm;
  const lat = radians(from.lat);
  const end = Math.asin(Math.sin(lat) * Math.cos(arc) + Math.cos(lat) * Math.sin(arc) * Math.cos(turn));
  const shift = Math.atan2(Math.sin(turn) * Math.sin(arc) * Math.cos(lat), Math.cos(arc) - Math.sin(lat) * Math.sin(end));

  return { lat: degrees(end), lng: from.lng + degrees(shift) };
}

/** The closed edge of a circle, as GeoJSON wants it: longitude first. */
export function ringEdge(middle: MapPlace, radiusKm: number): [number, number][] {
  return Array.from({ length: corners + 1 }, (_, index) => {
    const { lat, lng } = placeAt(middle, ((index % corners) * 360) / corners, radiusKm);

    return [lng, lat];
  });
}

/** The circles as one GeoJSON collection, the largest first so that a smaller one lies above it. */
export function ringShapes(middle: MapPlace, rings: readonly MapRing[]) {
  return {
    features: rings.toSorted((left, right) => right.radiusKm - left.radiusKm).map(({ id, radiusKm }) => ({
      geometry: { coordinates: [ringEdge(middle, radiusKm)], type: "Polygon" as const },
      properties: { id },
      type: "Feature" as const,
    })),
    type: "FeatureCollection" as const,
  };
}

/** The radius that a handle at this place means, in steps of 100 metres and inside the bounds of the field. */
export function draggedRadius(middle: MapPlace, handle: MapPlace): number {
  const radius = Math.round(haversineKm(middle, handle) * 10) / 10;

  return Math.min(courierRadiusKm.maximum, Math.max(courierRadiusKm.minimum, radius));
}
