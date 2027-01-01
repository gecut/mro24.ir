"use client";

import { useAfterLoad } from "@/shared/lib/client";
import { LatePart, useOpening } from "@/shared/ui";

import type { AccountAddress } from "./profile.types";

import { useMapAhead } from "./map-ahead.feature.client";

export type AddressSheetProps = {
  /** The address to change; without it the sheet adds one. */
  address?: AccountAddress | null;
  isOpen: boolean;
  /** `webEnv.neshanWebKey` of the server; null leaves the map out. */
  mapKey: null | string;
  onOpenChange: (open: boolean) => void;
  /** The shop has the address, the sheet is closed and the customer was told. A new address is the default one now. */
  onSaved: (address: AccountAddress) => void;
  /** Where the sheet opens; its texts follow. */
  place: "checkout" | "dashboard" | "header";
};

const loadBody = () => import("./_address-sheet-body.comp.client").then((module) => module.AddressSheetBody);

/**
 * Adds or changes one address of the member: the map when the shop has its key, then title, city and address. It saves by
 * itself, and its code comes after the page or with the first opening.
 *
 * @example
 * <AddressSheet isOpen={isOpen} mapKey={mapKey} onOpenChange={setOpen} onSaved={(address) => choose(address)} place="checkout" />
 */
export function AddressSheet(props: AddressSheetProps) {
  const opening = useOpening(props.isOpen);
  const afterLoad = useAfterLoad();

  // The header stands on every page; its list of addresses says when the map is near.
  useMapAhead(afterLoad && props.mapKey !== null && props.place !== "header");

  return (
    <LatePart isOpen={props.isOpen} load={loadBody} onUnavailable={() => props.onOpenChange(false)}>
      {(AddressSheetBody) => (opening > 0 ? <AddressSheetBody key={opening} {...props} /> : null)}
    </LatePart>
  );
}
