"use client";

import type { ReactNode } from "react";

import { Button } from "@heroui/react";
import { MapPoint } from "@solar-icons/react-perf/category/map/Linear";

import { formatNumber } from "@/shared/lib";

import type { DeliveryAddress } from "./delivery-address.feature.client";

export type OverviewTabProps = {
  addresses: NonNullable<DeliveryAddress["addresses"]>;
  choose: DeliveryAddress["choose"];
  current: DeliveryAddress["current"];
  onManageAddresses: () => void;
  orderCount: number;
  recentOrders: ReactNode;
};

/** The numbers of the member, the last orders and the addresses to deliver to. */
export function OverviewTab({ addresses, choose, current, onManageAddresses, orderCount, recentOrders }: OverviewTabProps) {
  return (
    <div className="space-y-6">
      <div className="flex items-stretch gap-3 text-center sm:gap-4">
        <div className="flex-1 rounded-3xl bg-secondary p-5 text-secondary-foreground sm:p-6">
          <p className="text-[11px] font-bold text-surface-tertiary sm:text-xs">کل سفارش‌ها</p>
          <p className="mt-2 text-xl font-black sm:text-3xl">{formatNumber(orderCount)} سفارش</p>
        </div>
        <div className="flex-1 rounded-3xl bg-default/60 p-5 sm:p-6">
          <p className="text-[11px] font-bold text-muted sm:text-xs">آدرس‌های ثبت‌شده</p>
          <p className="mt-2 text-xl font-black text-primary sm:text-3xl">{formatNumber(addresses.length)} آدرس</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="space-y-3 rounded-3xl bg-default/60 p-5 sm:p-6">
          <h2 className="text-base font-extrabold text-foreground">خلاصه آخرین سفارش‌ها</h2>
          {recentOrders}
        </div>

        <div className="rounded-3xl bg-default/60 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-extrabold text-foreground">آدرس‌های تحویل ثبت‌شده</h2>
            <Button className="rounded-lg px-4 text-xs font-bold" onPress={onManageAddresses} size="sm" variant="primary">
              <MapPoint size={15} />
              مدیریت آدرس‌ها
            </Button>
          </div>
          <div className="grid grid-cols-1 gap-3.5">
            {addresses.map((address) => {
              const isSelected = address.id === current?.id;

              return (
                <button
                  key={address.id}
                  aria-pressed={isSelected}
                  className={`w-full cursor-pointer space-y-1.5 rounded-[16px] bg-background p-4 text-right transition-[background-color,box-shadow,scale] duration-160 ease-[cubic-bezier(0.23,1,0.32,1)] sm:rounded-lg ${
                    isSelected ? "ring-2 ring-primary" : "hover:bg-background/80"
                  }`}
                  onClick={() => void choose(address, "آدرس پیش‌فرض تحویل تغییر کرد")}
                  type="button"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="min-w-0 text-sm font-extrabold text-foreground">{address.label ? `${address.label} — ${address.city}` : address.city}</span>
                  </div>
                  <p className="text-xs leading-relaxed text-muted">{address.addressLine}</p>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
