"use client";

import { Button } from "@heroui/react";
import { MapPoint, MapPointAdd } from "@solar-icons/react-perf/category/map/Linear";
import { CheckCircle } from "@solar-icons/react-perf/category/ui/Linear";
import { UserRounded } from "@solar-icons/react-perf/category/users/Linear";
import Link from "next/link";

import { useAccountGate } from "@/shared/lib/client";
import { BottomSheet } from "@/shared/ui";

import type { DeliveryAddress } from "./delivery-address.feature.client";

export type DeliveryAddressSheetProps = {
  delivery: DeliveryAddress;
  hasMap: boolean;
  isOpen: boolean;
  onAdd: () => void;
  onClose: (options?: { isNavigating?: boolean }) => void;
};

const noteClass = "rounded-xl bg-default/60 p-4 text-xs leading-relaxed text-muted";

function AddressChoices({ delivery, onClose }: Pick<DeliveryAddressSheetProps, "delivery" | "onClose">) {
  const { addresses, choose, current, isMember } = delivery;

  if (!isMember) return <div className={noteClass}>برای مشاهده، انتخاب و ثبت آدرس‌های تحویل، ابتدا وارد حساب کاربری خود شوید.</div>;
  if (addresses === null) return <div className={noteClass} role="status">در حال دریافت آدرس‌ها...</div>;
  if (addresses.length === 0) return <div className={noteClass}>هنوز آدرسی ثبت نکرده‌اید. می‌توانید از دکمه زیر آدرس جدید اضافه کنید.</div>;

  return (
    <div className="space-y-2">
      {addresses.map((address) => {
        const isActive = address.id === current?.id;

        return (
          <button
            key={address.id}
            aria-pressed={isActive}
            className={`flex w-full cursor-pointer items-center justify-between gap-2.5 rounded-lg p-3 text-right transition-colors ${
              isActive ? "bg-primary text-primary-foreground" : "bg-default/60 text-foreground hover:bg-default/30"
            }`}
            onClick={() => {
              void choose(address, "آدرس تحویل انتخاب شد");
              onClose();
            }}
            type="button"
          >
            <div className="min-w-0 space-y-0.5">
              <p className="text-xs font-black">{address.label ? `${address.label} — ${address.city}` : address.city}</p>
              <p className={`line-clamp-1 text-[11px] ${isActive ? "text-primary-foreground/85" : "text-muted"}`}>{address.addressLine}</p>
            </div>
            {isActive ? <CheckCircle className="shrink-0 text-primary-foreground" size={18} /> : null}
          </button>
        );
      })}
    </div>
  );
}

/** The addresses to deliver to, from the header of every page. */
export function DeliveryAddressSheet({ delivery, hasMap, isOpen, onAdd, onClose }: DeliveryAddressSheetProps) {
  const openAccountGate = useAccountGate();

  return (
    <BottomSheet
      closeAriaLabel="بستن انتخابگر آدرس"
      description="آدرس ارسال سفارش‌های هایپرمارکتی خود را انتخاب کنید."
      footer={
        delivery.isMember ? (
          <div className="flex w-full flex-col gap-2">
            <Button className="rounded-lg text-xs font-bold" fullWidth onPress={onAdd} size="md" variant="primary">
              <MapPointAdd size={16} />
              {hasMap ? "ثبت آدرس جدید روی نقشه" : "ثبت آدرس جدید"}
            </Button>
            <Link
              className="flex min-h-10 w-full items-center justify-center rounded-lg bg-default/40 px-4 py-2 text-xs font-bold text-foreground transition-colors hover:bg-default/60"
              href="/profile?tab=addresses"
              onClick={() => onClose({ isNavigating: true })}
            >
              مدیریت آدرس‌ها در داشبورد
            </Link>
          </div>
        ) : (
          <Button
            className="rounded-lg text-xs font-bold"
            fullWidth
            onPress={() => {
              onClose();
              openAccountGate({ reason: "برای مشاهده و ثبت آدرس‌های تحویل، وارد حساب کاربری خود شوید." });
            }}
            size="md"
            variant="primary"
          >
            <UserRounded size={16} />
            ورود برای مدیریت آدرس‌ها
          </Button>
        )
      }
      icon={<MapPoint size={18} />}
      isOpen={isOpen}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      size="sm"
      title="انتخاب آدرس تحویل"
    >
      <AddressChoices delivery={delivery} onClose={onClose} />
    </BottomSheet>
  );
}
