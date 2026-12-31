"use client";

import { LatePart } from "@/shared/ui";

import type { AddressFormDialogProps } from "./address-form-dialog.comp.client";

const loadDialog = () => import("./address-form-dialog.comp.client").then((module) => module.AddressFormDialog);

/** The form of one address, loaded after the page or with the first opening. */
export function DeferredAddressFormDialog(props: AddressFormDialogProps) {
  return (
    <LatePart isOpen={props.isOpen} load={loadDialog} onUnavailable={() => props.onOpenChange(false)}>
      {/* A new form for every opening, so a form that was closed leaves nothing behind. */}
      {(AddressFormDialog) => <AddressFormDialog key={String(props.isOpen)} {...props} />}
    </LatePart>
  );
}
