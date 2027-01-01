import { courierRadiusKm } from "@repo/schema/checkout/courier-radius";
import { addressBounds } from "@repo/schema/customers/address-bounds";

/** As much of the state of a Payload form as the map reads. */
type FormFields = Partial<Record<string, { rows?: readonly unknown[]; value?: unknown }>>;
type Bounds = { maximum: number; minimum: number };

export const zonePaths = {
  lat: "courierZones.originLat",
  lng: "courierZones.originLng",
  radius: (row: number) => `courierZones.rings.${row}.radiusKm`,
  rings: "courierZones.rings",
} as const;

export type CourierZonesOnMap = {
  /** The shop, or null while one of its two numbers is missing or wrong. */
  origin: { lat: number; lng: number } | null;
  /** The rings that have a radius; `id` is the path of that radius in the form. */
  rings: { id: string; radiusKm: number }[];
};

const within = (value: unknown, { maximum, minimum }: Bounds): value is number => (
  typeof value === "number" && value >= minimum && value <= maximum
);

/** What of the form can be drawn. A number that is half written or out of bounds is left out; the form itself refuses it. */
export function zonesOf(fields: FormFields): CourierZonesOnMap {
  const lat = fields[zonePaths.lat]?.value;
  const lng = fields[zonePaths.lng]?.value;
  const rows = fields[zonePaths.rings]?.rows ?? [];

  return {
    origin: within(lat, addressBounds.lat) && within(lng, addressBounds.lng) ? { lat, lng } : null,
    rings: rows.flatMap((_, row) => {
      const id = zonePaths.radius(row);
      const radiusKm = fields[id]?.value;

      return within(radiusKm, courierRadiusKm) ? [{ id, radiusKm }] : [];
    }),
  };
}

/** What the person can do next on the map. */
export function zonesHint({ origin, rings }: CourierZonesOnMap): string {
  if (origin === null) return "جای فروشگاه را روی نقشه لمس کنید.";
  if (rings.length === 0) return "برای جابه‌جا کردن فروشگاه، پین را بکشید. حلقه‌ها را پایین همین بخش اضافه کنید.";

  return "پین را بکشید تا جای فروشگاه عوض شود. برچسب هر حلقه را بکشید تا شعاع آن عوض شود.";
}
