"use client";

import { Button } from "@heroui/react";
import { MapPoint } from "@solar-icons/react-perf/category/map/Linear";

import type { DeliveryAddress } from "./delivery-address.feature.client";

export type DeliveryAddressButtonProps = {
  className?: string;
  delivery: DeliveryAddress;
  /** Shows the list of addresses. */
  onShow: () => void;
};

/** Where the next order goes: the city of the address at hand, and the way to choose another. */
export function DeliveryAddressButton({ className, delivery, onShow }: DeliveryAddressButtonProps) {
  const { current, open } = delivery;

  return (
    <Button
      aria-haspopup="dialog"
      aria-label={current ? `نشانی تحویل: ${current.label || current.city}. تغییر نشانی` : undefined}
      className={className}
      onPress={() => open(onShow)}
      type="button"
      variant="ghost"
    >
      <MapPoint aria-hidden="true" className="text-accent size-4.5 shrink-0" />
      <span className="truncate">{current?.city ?? "انتخاب نشانی"}</span>
    </Button>
  );
}
