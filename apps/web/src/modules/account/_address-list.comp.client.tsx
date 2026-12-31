"use client";

import { Button } from "@heroui/react";
import { cn } from "@heroui/styles";
import { MapPoint } from "@solar-icons/react-perf/category/map/Linear";
import { Pen } from "@solar-icons/react-perf/category/messages/Linear";
import { CheckCircle, TrashBinTrash } from "@solar-icons/react-perf/category/ui/Linear";

import { formatMobile } from "@/shared/lib";
import { EmptyState, Ltr } from "@/shared/ui";

import type { AccountAddress } from "./profile.types";

import { AccountStatusChip } from "./status-chip.comp";

export type AddressListProps = {
  addresses: AccountAddress[];
  /** Opens the empty form; shown only when there is no address yet. */
  onAdd: () => void;
  onDelete: (address: AccountAddress) => void;
  onEdit: (address: AccountAddress) => void;
  onSetDefault: (addressId: AccountAddress["id"]) => void;
  /** The address with a request in flight; any value disables the row actions. */
  pendingAddressId: AccountAddress["id"] | null;
};

export function AddressList({
  addresses,
  onAdd,
  onDelete,
  onEdit,
  onSetDefault,
  pendingAddressId,
}: AddressListProps) {
  return (
    <section aria-label="نشانی‌های ذخیره‌شده">
      {addresses.length > 0 ? (
        <ul className="bg-surface-secondary rounded-surface grid gap-3 p-4 sm:p-5 md:grid-cols-2">
          {addresses.map((address) => (
            <li
              key={String(address.id)}
              className={cn("rounded-card flex flex-col gap-3 p-4", address.isDefault ? "bg-accent/10" : "bg-surface")}
            >
              <div className="flex items-start justify-between gap-3">
                <h2 className="type-body min-w-0 font-semibold break-words">
                  {address.label || address.receiverName}
                </h2>
                {address.isDefault ? (
                  <AccountStatusChip status="success">
                    <CheckCircle className="me-1 inline size-3" />
                    پیش‌فرض
                  </AccountStatusChip>
                ) : null}
              </div>
              <div className="type-caption text-muted grow">
                <p className="leading-7 break-words">
                  {address.province}، {address.city}، {address.fullAddress}
                </p>
                <p className="mt-1">
                  <Ltr>{formatMobile(address.phone)}</Ltr> · <Ltr>{address.postalCode}</Ltr>
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2 *:w-full">
                {!address.isDefault ? (
                  <Button
                    className="col-span-2"
                    isPending={pendingAddressId !== null}
                    onPress={() => onSetDefault(address.id)}
                    size="sm"
                    variant="secondary"
                  >
                    انتخاب پیش‌فرض
                  </Button>
                ) : null}
                <Button onPress={() => onEdit(address)} size="sm" variant="outline">
                  <Pen aria-hidden="true" className="size-4" />
                  ویرایش
                </Button>
                <Button
                  isPending={pendingAddressId !== null}
                  onPress={() => onDelete(address)}
                  size="sm"
                  variant="danger-soft"
                >
                  <TrashBinTrash aria-hidden="true" className="size-4" />
                  حذف
                </Button>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState
          icon={<MapPoint className="size-8" />}
          action={
            <Button onPress={onAdd} variant="primary">
              افزودن نشانی
            </Button>
          }
          description="برای تسویهٔ سریع‌تر، اولین نشانی خود را ثبت کنید."
          title="هنوز نشانی ثبت نشده است"
        />
      )}
    </section>
  );
}
