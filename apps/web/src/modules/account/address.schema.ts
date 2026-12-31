import { addressBounds } from "@repo/contracts/address-bounds";
import * as z from "zod";

import { formatNumber } from "@/shared/lib";

/** The point of an address on the map. */
export type AddressPosition = { lat: number; lng: number };

function tooLong(subject: string, maxLength: number): string {
  return `${subject} حداکثر ${formatNumber(maxLength)} نویسه است.`;
}

/** The three fields of the address form, trimmed, with the bounds of the shop. An empty field is asked for by the form itself. */
export const addressFormSchema = z.object({
  addressLine: z.string().trim()
    .min(addressBounds.addressLine.minLength, `نشانی باید دست‌کم ${formatNumber(addressBounds.addressLine.minLength)} نویسه باشد.`)
    .max(addressBounds.addressLine.maxLength, tooLong("نشانی", addressBounds.addressLine.maxLength)),
  city: z.string().trim()
    .max(addressBounds.city.maxLength, tooLong("نام شهر و محله", addressBounds.city.maxLength)),
  label: z.string().trim()
    .max(addressBounds.label.maxLength, tooLong("عنوان آدرس", addressBounds.label.maxLength)),
});

export type AddressFormValues = z.output<typeof addressFormSchema>;
