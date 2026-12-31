import type { AddressPosition } from "@repo/schema/customers/address";

/** The fields of the address form as an address stores them; what the form leaves out stays out. */
export function toAddressData(input: {
  addressLine?: string | undefined
  city?: string | undefined
  label?: string | null | undefined
  position?: AddressPosition | null | undefined
}) {
  return {
    ...(input.addressLine === undefined ? {} : { addressLine: input.addressLine, }),
    ...(input.city === undefined ? {} : { city: input.city, }),
    ...(input.label === undefined ? {} : { label: input.label, }),
    // Null takes the point off; without the field it stays.
    ...(input.position === undefined
      ? {}
      : { lat: input.position?.lat ?? null, lng: input.position?.lng ?? null, }),
  };
}
