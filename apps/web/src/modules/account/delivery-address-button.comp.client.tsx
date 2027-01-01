"use client";

import { MapPoint } from "@solar-icons/react-perf/category/map/Linear";

import type { DeliveryAddress } from "./delivery-address.feature.client";

export type DeliveryAddressButtonProps = {
  className?: string;
  delivery: DeliveryAddress;
  /** Shows the list of addresses. */
  onShow: () => void;
};

/** Where the next order goes: the city of the address at hand, and the way to choose another. */
export function DeliveryAddressButton({ className, delivery: { current, open }, onShow }: DeliveryAddressButtonProps) {
  return (
    <button aria-haspopup="dialog" aria-label={current ? `انتخاب آدرس (${current.city})` : "انتخاب آدرس"} className={className} onClick={() => open(onShow)} type="button">
      <MapPoint className="shrink-0 text-primary" size={18} />
      <span className="truncate">{current ? current.city : "انتخاب آدرس"}</span>
    </button>
  );
}
