"use client";

import { Button } from "@heroui/react";
import { useState } from "react";

import { PageHeader, StatusMessage } from "@/shared/ui";

import type { AddressPayload } from "./address.schema";
import type { AccountAddress, DeliveryArea } from "./profile.types";

import { AddressList } from "./_address-list.comp.client";
import { useAccountAddresses } from "./addresses.feature.client";
import { ConfirmActionDialog } from "./confirm-action-dialog.comp.client";
import { DeferredAddressFormDialog } from "./deferred-address-form-dialog.comp.client";

export type AddressesPageProps = {
  /** The cities to choose from; null lets the customer write any city. */
  deliveryArea: DeliveryArea | null;
  initial: AccountAddress[];
  /** The key of the map in the browser; null hides the map from the address form. */
  mapKey: null | string;
};

export function AddressesPage({ deliveryArea, initial, mapKey }: AddressesPageProps) {
  const { addresses, clearNotice, explanation, isSaving, notice, pendingAddressId, remove, save, setDefault } = useAccountAddresses(initial);
  const [editingAddress, setEditingAddress] = useState<AccountAddress | null>(
    null,
  );
  const [deletingAddress, setDeletingAddress] = useState<AccountAddress | null>(
    null,
  );
  const [modalOpen, setModalOpen] = useState(false);

  async function saveAddress(payload: AddressPayload) {
    if (!(await save(editingAddress?.id ?? null, payload))) return;
    setModalOpen(false);
    setEditingAddress(null);
  }

  async function removeAddress() {
    if (deletingAddress && (await remove(deletingAddress.id))) setDeletingAddress(null);
  }

  function openForm(address: AccountAddress | null) {
    setEditingAddress(address);
    setModalOpen(true);
    clearNotice();
  }

  // An open question or form covers the page, so it shows the refusal itself.
  const refusal = notice?.tone === "danger" ? notice.text : null;

  return (
    <div className="space-y-6">
      <PageHeader
        className="pb-2"
        actions={
          <Button onPress={() => openForm(null)} variant="primary">
            افزودن نشانی
          </Button>
        }
        description={explanation}
        title="نشانی‌های من"
      />

      {notice ? (
        <StatusMessage tone={notice.tone}>{notice.text}</StatusMessage>
      ) : null}

      <AddressList
        addresses={addresses}
        onAdd={() => openForm(null)}
        onDelete={(address) => {
          setDeletingAddress(address);
          clearNotice();
        }}
        onEdit={openForm}
        onSetDefault={(addressId) => void setDefault(addressId)}
        pendingAddressId={pendingAddressId}
      />

      <DeferredAddressFormDialog
        key={`${modalOpen}-${editingAddress?.id ?? "new"}`}
        address={editingAddress}
        deliveryArea={deliveryArea}
        error={refusal}
        isOpen={modalOpen}
        isPending={isSaving}
        mapKey={mapKey}
        onOpenChange={setModalOpen}
        onSubmit={saveAddress}
      />

      <ConfirmActionDialog
        actionLabel="حذف نشانی"
        description="این نشانی برای همیشه حذف می‌شود و قابل بازگردانی نیست."
        error={refusal}
        isOpen={deletingAddress !== null}
        isPending={pendingAddressId !== null}
        onConfirm={removeAddress}
        onOpenChange={(open) => {
          if (!open) setDeletingAddress(null);
        }}
        title="حذف این نشانی؟"
      />
    </div>
  );
}
