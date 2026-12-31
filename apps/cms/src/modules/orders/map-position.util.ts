type StoredPosition = { lat?: null | number; lng?: null | number };

/** The point on the map of a stored address. Null for an address that has none, as every one from before the map. */
export function mapPosition({ lat, lng }: StoredPosition) {
  return typeof lat === "number" && typeof lng === "number" ? { lat, lng } : null;
}
