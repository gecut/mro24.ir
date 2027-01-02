"use client";

import { Button, Chip } from "@heroui/react";
import { MapPointAdd } from "@solar-icons/react-perf/category/map/Linear";
import { Pen2 } from "@solar-icons/react-perf/category/messages/Linear";
import { TrashBinTrash } from "@solar-icons/react-perf/category/ui/Linear";
import { useState } from "react";

import type { DeliveryAddress } from "./delivery-address.feature.client";
import type { AccountAddress } from "./profile.types";

import { AddressSheet } from "./address-sheet.comp.client";

export type AddressesTabProps = Pick<DeliveryAddress, "choose" | "current" | "remove" | "take"> & {
  addresses: AccountAddress[];
  mapKey: null | string;
};

/** The addresses of the member: choosing the one to deliver to, adding, changing and deleting. */
export function AddressesTab({ addresses, choose, current, mapKey, remove, take }: AddressesTabProps) {
  const [isOpen, setOpen] = useState(false);
  const [edited, setEdited] = useState<AccountAddress | null>(null);

  function openSheet(address: AccountAddress | null) {
    setEdited(address);
    setOpen(true);
  }

  return (
    <div className="space-y-4 rounded-3xl bg-default/60 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <h2 className="text-lg font-black text-foreground">آدرس‌های من</h2>
          <p className="text-xs text-muted">آدرس پیش‌فرض تحویل سفارش را انتخاب، ویرایش یا آدرس جدید اضافه کنید.</p>
        </div>
        <Button className="w-full rounded-lg px-4 text-xs font-bold sm:w-auto" onPress={() => openSheet(null)} variant="primary">
          <MapPointAdd size={16} />
          افزودن آدرس جدید
        </Button>
      </div>

      {addresses.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {addresses.map((address) => {
            const isSelected = address.id === current?.id;
            const select = () => void choose(address, "آدرس پیش‌فرض تحویل تغییر کرد");

            return (
              <div
                key={address.id}
                aria-pressed={isSelected}
                className={`flex cursor-pointer flex-col justify-between gap-4 rounded-[20px] bg-background p-3 transition-[background-color,box-shadow,scale] duration-160 ease-[cubic-bezier(0.23,1,0.32,1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                  isSelected ? "ring-2 ring-primary" : "hover:bg-background/80"
                }`}
                onClick={select}
                onKeyDown={(event) => {
                  if (event.key !== "Enter" && event.key !== " ") return;
                  event.preventDefault();
                  select();
                }}
                role="button"
                tabIndex={0}
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                      {address.label ? <span className="min-w-0 text-sm font-extrabold text-foreground">{address.label}</span> : null}
                      <Chip className="rounded-[8px] bg-default/30 px-2 py-0.5 text-xs font-bold text-foreground" color="default" size="sm">
                        {address.city}
                      </Chip>
                    </div>
                  </div>
                  <p className="text-xs leading-relaxed text-muted">{address.addressLine}</p>
                </div>

                <div className="grid w-full grid-cols-2 gap-2" onClick={(event) => event.stopPropagation()} onKeyDown={(event) => event.stopPropagation()}>
                  <Button className="w-full rounded-[8px]! px-3 py-1.5 text-xs font-bold text-foreground" onPress={() => openSheet(address)} size="sm" variant="tertiary">
                    <Pen2 size={14} />
                    ویرایش
                  </Button>
                  <Button className="w-full rounded-[8px]! px-3 py-1.5 text-xs font-bold" onPress={() => void remove(address.id)} size="sm" variant="danger">
                    <TrashBinTrash size={14} />
                    حذف
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="rounded-[20px] bg-background p-8 text-right text-sm text-muted">هنوز آدرسی ثبت نشده است.</div>
      )}

      <AddressSheet address={edited} isOpen={isOpen} mapKey={mapKey} onOpenChange={setOpen} onSaved={take} place="dashboard" />
    </div>
  );
}
