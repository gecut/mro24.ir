import type { StaffReceiver } from "@repo/contracts/cms";

import { streetLine } from "@/shared/lib/street-line.util";

import type { Order } from "../../generated/payload-types";

import { orderAddressSnapshot } from "./address-snapshot.util";
import { mapPosition } from "./map-position.util";
import { orderBuyer } from "./order.mapper";

/**
 * To whom and where a parcel goes, as staff see it: the address in one line, from the province to the unit. A pickup is
 * taken by the buyer.
 */
export function staffReceiver(order: Pick<Order, "customerSnapshot" | "shippingAddressSnapshot">): StaffReceiver {
  const snapshot = orderAddressSnapshot(order);

  if (snapshot === null) {
    const { name, phone } = orderBuyer(order);

    return { address: null, mobile: phone, name, position: null, postalCode: null };
  }

  return {
    address: [snapshot.province, snapshot.city, streetLine(snapshot)].filter(Boolean).join("، "),
    mobile: snapshot.recipientPhone,
    name: `${snapshot.recipientFirstName} ${snapshot.recipientLastName}`.trim(),
    position: mapPosition(snapshot),
    postalCode: snapshot.postalCode ?? null,
  };
}
