"use client";

import { LatePart, useOverlay } from "@/shared/ui";

import type { DeliveryAddress } from "./delivery-address.feature.client";

/** The name of the sheet for `useOverlay`. */
export const deliveryAddressOverlay = "delivery-address";

const loadSheet = () => import("./_delivery-address-sheet.comp.client").then((module) => module.DeliveryAddressSheet);

/** The list of delivery addresses, loaded after the page or with the first opening. */
export function DeferredDeliveryAddressSheet({ delivery }: { delivery: DeliveryAddress }) {
  const { closeOverlay, isOpen } = useOverlay();
  const open = isOpen(deliveryAddressOverlay);

  return (
    <LatePart isOpen={open} load={loadSheet} onUnavailable={closeOverlay}>
      {(DeliveryAddressSheet) => <DeliveryAddressSheet delivery={delivery} isOpen={open} onClose={closeOverlay} />}
    </LatePart>
  );
}
