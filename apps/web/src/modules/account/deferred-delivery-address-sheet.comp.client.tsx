"use client";

import { useState } from "react";

import { LatePart, useOverlay } from "@/shared/ui";

import type { DeliveryAddress } from "./delivery-address.feature.client";

import { AddressSheet } from "./address-sheet.comp.client";
import { useMapAhead } from "./map-ahead.feature.client";

/** The name of the sheet for `useOverlay`. */
export const deliveryAddressOverlay = "delivery-address";

const loadSheet = () => import("./_delivery-address-sheet.comp.client").then((module) => module.DeliveryAddressSheet);

/** The list of delivery addresses and the form for a new one, loaded after the page or with the first opening. */
export function DeferredDeliveryAddressSheet({ delivery, mapKey }: { delivery: DeliveryAddress; mapKey: null | string }) {
  const { closeOverlay, isOpen } = useOverlay();
  const [isAdding, setAdding] = useState(false);
  const isListOpen = isOpen(deliveryAddressOverlay);

  useMapAhead(mapKey !== null && isListOpen);

  return (
    <>
      <LatePart isOpen={isListOpen} load={loadSheet} onUnavailable={closeOverlay}>
        {(DeliveryAddressSheet) => <DeliveryAddressSheet delivery={delivery} hasMap={mapKey !== null} isOpen={isListOpen && !isAdding} onAdd={() => setAdding(true)} onClose={closeOverlay} />}
      </LatePart>
      {/* «بازگشت» leads back to the list, and a saved address closes both. */}
      <AddressSheet
        isOpen={isListOpen && isAdding}
        mapKey={mapKey}
        onOpenChange={setAdding}
        onSaved={(address) => {
          delivery.take(address);
          closeOverlay();
        }}
        place="header"
      />
    </>
  );
}
