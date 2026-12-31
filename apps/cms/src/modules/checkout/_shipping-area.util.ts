import { APIError } from "payload";

import type { ShippingMethod } from "../../generated/payload-types";

/** Shown at its field. An `APIError`, because the edit form shows its message as it is. */
const refusal = (path: string, message: string) => new APIError(message, 400, { errors: [{ message, path, }], });

/** Why an active courier has no clear area, or null. Without this check it would silently go everywhere, or nowhere. */
export function courierAreaRefusal(method: Partial<ShippingMethod>, hasMapKey: boolean): APIError | null {
  if (method.provider !== "courier" || method.active === false) return null;

  const { originLat, originLng, rings } = method.courierZones ?? {};
  const hasPoint = originLat != null && originLng != null;

  if (rings?.length) {
    if (!hasPoint) return refusal("courierZones.originLat", "برای حلقه‌ها، عرض و طول جغرافیایی فروشگاه را هم بنویسید.");
    if (new Set(rings.map(({ radiusKm }) => radiusKm)).size < rings.length) {
      return refusal("courierZones.rings", "دو حلقه شعاع یکسان دارند. برای هر شعاع یک حلقه بگذارید.");
    }

    // A customer sets the point of an address on the map only.
    return hasMapKey
      ? null
      : refusal("courierZones.rings", "نقشه سایت هنوز روشن نیست و مشتری نمی‌تواند محل نشانی را مشخص کند. تا آن وقت، حلقه‌ها را حذف کنید و شهرهای زیر پوشش را بنویسید.");
  }
  if (originLat != null || originLng != null) return refusal("courierZones.rings", "محل فروشگاه را نوشته‌اید. دست‌کم یک حلقه هم بسازید.");

  return method.cities?.length || method.provinces?.length
    ? null
    : refusal("cities", "معلوم نیست پیک به کجا می‌رود. شهرهای زیر پوشش یا حلقه‌ها را بنویسید، یا «فعال» را خاموش کنید.");
}
