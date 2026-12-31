import { cityKey } from "@repo/contracts/city-key";

import type { DeliveryArea } from "./profile.types";

/** The choice that lets the customer write a city that is not in the list. */
export const otherCityId = "other";

/** The city of the list that a name stands for, in the spelling of the list; null when the list has none. */
export function listedCity(area: DeliveryArea, name: string): null | string {
  const key = cityKey(name);

  return area.cities.find((city) => cityKey(city) === key) ?? null;
}

/** The choices of the city field. */
export function cityOptions(area: DeliveryArea): { id: string; label: string }[] {
  return [
    ...area.cities.map((city) => ({ id: city, label: city })),
    ...(area.isClosed ? [] : [{ id: otherCityId, label: "شهر دیگر" }]),
  ];
}
