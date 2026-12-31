import { mapPosition } from "@/modules/orders";

import type { Address } from "../../generated/payload-types";

/** A stored address as the address and checkout operations return it. */
export function toAddress(address: Address) {
  return {
    addressLine: address.addressLine,
    city: address.city,
    id: address.id,
    isDefault: address.isDefault ?? false,
    label: address.label ?? null,
    position: mapPosition(address),
  };
}
