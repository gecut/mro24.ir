"use client";

import { RadioGroup } from "@heroui/react";
import { CheckCircle } from "@solar-icons/react-perf/category/ui/Linear";

import { RadioTile } from "@/shared/ui";

/** A saved address as plain data. */
export type CheckoutAddressOption = {
  city: string;
  fullAddress: string;
  id: number | string;
  label?: null | string;
  province: string;
  receiverName: string;
};

export type CheckoutAddressOptionsProps = {
  addresses: ReadonlyArray<CheckoutAddressOption>;
  /** The choice is made, for example because the order is already placed. */
  isDisabled?: boolean;
  onChange: (addressId: string) => void;
  value: string;
};

/** One selectable tile per saved address. */
export function CheckoutAddressOptions({
  addresses,
  isDisabled = false,
  onChange,
  value,
}: CheckoutAddressOptionsProps) {
  return (
    <RadioGroup
      aria-label="نشانی تحویل"
      className="tone-on-soft mt-4 grid gap-3 sm:grid-cols-2"
      isDisabled={isDisabled}
      name="address"
      onChange={onChange}
      value={value}
    >
      {addresses.map((address) => (
        <RadioTile
          key={String(address.id)}
          appearance="option"
          className="block p-4"
          radius="card"
          value={String(address.id)}
        >
          {({ isSelected }) => (
            <>
              <span className="flex items-center justify-between gap-3">
                <strong>{address.label || address.receiverName}</strong>
                {isSelected ? (
                  <CheckCircle aria-hidden="true" className="size-5" />
                ) : null}
              </span>
              <span className="type-caption text-muted mt-2 block">
                {address.province}، {address.city}، {address.fullAddress}
              </span>
            </>
          )}
        </RadioTile>
      ))}
    </RadioGroup>
  );
}
