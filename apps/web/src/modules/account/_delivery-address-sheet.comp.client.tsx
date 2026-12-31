"use client";

import { Button } from "@heroui/react";
import { cn } from "@heroui/styles";
import { MapPoint, MapPointAdd } from "@solar-icons/react-perf/category/map/Linear";
import { CheckCircle } from "@solar-icons/react-perf/category/ui/Linear";

import { DrawerSheet, LinkButton, StatusRegion } from "@/shared/ui";

import type { DeliveryAddress } from "./delivery-address.feature.client";

export type DeliveryAddressSheetProps = {
  delivery: DeliveryAddress;
  isOpen: boolean;
  onClose: (options?: { isNavigating?: boolean }) => void;
};

/** The addresses of the member as one list to choose from. The choice is the default address of the account. */
export function DeliveryAddressSheet({ delivery, isOpen, onClose }: DeliveryAddressSheetProps) {
  const { addresses, choose, notice, pendingId } = delivery;

  return (
    <DrawerSheet
      description="سفارش بعدی به این نشانی فرستاده می‌شود."
      footer={
        <LinkButton
          className="w-full"
          href="/profile/addresses"
          onClick={() => onClose({ isNavigating: true })}
        >
          <MapPointAdd aria-hidden="true" className="size-4.5" />
          ثبت و ویرایش نشانی‌ها
        </LinkButton>
      }
      icon={<MapPoint className="size-5" />}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
      open={isOpen}
      title="انتخاب نشانی تحویل"
    >
      <div className="grid gap-2 px-4 pb-4 sm:px-6">
        {addresses?.length === 0 ? (
          <p className="bg-surface-secondary rounded-soft type-body text-muted p-4">
            هنوز نشانی‌ای ثبت نکرده‌اید. اولین نشانی را در داشبورد ثبت کنید.
          </p>
        ) : null}
        {addresses === null ? <p className="type-body text-muted p-4">در حال خواندن نشانی‌ها…</p> : null}
        {addresses?.map((address) => (
          <Button
            key={address.id}
            aria-pressed={address.isDefault}
            className={cn(
              "h-auto w-full justify-between gap-3 px-3.5 py-3 text-start whitespace-normal",
              address.isDefault ? "bg-accent text-accent-foreground" : "bg-surface-secondary text-foreground",
            )}
            isPending={pendingId === address.id}
            onPress={async () => {
              if (await choose(address.id)) onClose();
            }}
            variant="ghost"
          >
            <span className="grid min-w-0 gap-0.5">
              <span className="type-body truncate font-semibold">
                {address.label || address.receiverName}، {address.city}
              </span>
              <span className={cn("type-caption line-clamp-1 font-normal", !address.isDefault && "text-muted")}>
                {address.fullAddress}
              </span>
            </span>
            {address.isDefault ? <CheckCircle aria-hidden="true" className="size-5 shrink-0" /> : null}
          </Button>
        ))}
        <StatusRegion message={notice} />
      </div>
    </DrawerSheet>
  );
}
