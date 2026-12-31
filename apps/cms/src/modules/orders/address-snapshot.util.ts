import type { Order } from "../../generated/payload-types";

type StoredSnapshot = NonNullable<Order["shippingAddressSnapshot"]>;

/** The address that an order recorded. */
export type AddressSnapshot = StoredSnapshot & { recipientPhone: string };

/** The address of an order, or null for a pickup: the database reads a missing group back with empty fields. */
export function orderAddressSnapshot({ shippingAddressSnapshot: stored }: Pick<Order, "shippingAddressSnapshot">): AddressSnapshot | null {
  if (!stored?.recipientPhone) return null;

  return { ...stored, recipientPhone: stored.recipientPhone };
}
