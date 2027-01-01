import * as z from "zod";

import { defineEntity, field } from "@nexload-sdk/payload-schema";

import { iranianMobileField, postalCodeField } from "../fields/index";
import { addressBounds } from "./address-bounds.constants";

export { addressBounds } from "./address-bounds.constants";

/** Where the goods go. A customer writes the city with its quarter and the address; the rest is optional and only staff fill it. */
const placeFields = {
  province: field.text({ nullable: true, payload: { label: "استان", }, trim: true, }),
  city: field.text({ ...addressBounds.city, payload: { label: "شهر و محله", }, required: true, trim: true, }),
  postalCode: postalCodeField({ label: "کد پستی", nullable: true, }),
  addressLine: field.textarea({
    ...addressBounds.addressLine,
    payload: { label: "نشانی کامل", },
    required: true,
    trim: true,
  }),
  plaque: field.text({ ...addressBounds.plaque, nullable: true, payload: { label: "پلاک", }, trim: true, }),
  unit: field.text({ nullable: true, payload: { label: "واحد", }, trim: true, }),
  // The point that the customer chose on the map. Both or none: `addressPositionSchema` holds them together.
  lat: field.number({ ...addressBounds.lat, nullable: true, payload: { label: "عرض جغرافیایی", }, }),
  lng: field.number({ ...addressBounds.lng, nullable: true, payload: { label: "طول جغرافیایی", }, }),
} as const;

/** The address as an order keeps it, with the customer of that day as the receiver. */
export const addressSnapshotFields = {
  recipientFirstName: field.text({ ...addressBounds.recipientName, payload: { label: "نام گیرنده", }, required: true, trim: true, }),
  recipientLastName: field.text({ ...addressBounds.recipientName, payload: { label: "نام خانوادگی گیرنده", }, required: true, trim: true, }),
  recipientPhone: iranianMobileField({ label: "شماره موبایل گیرنده", required: true, }),
  ...placeFields,
} as const;

export const addressEntity = defineEntity({
  name: "Address",
  fields: {
    customer: field.relationship({
      payload: { index: true, label: "مشتری", },
      relationTo: "customers",
      required: true,
    }),
    label: field.text({
      ...addressBounds.label,
      nullable: true,
      payload: { label: "عنوان نشانی", admin: { description: "مثلاً خانه یا محل کار.", }, },
      trim: true,
    }),
    ...placeFields,
    postalCode: postalCodeField({ description: "۱۰ رقم، بدون خط تیره.", label: "کد پستی", nullable: true, }),
    isDefault: field.boolean({
      defaultValue: false,
      payload: { index: true, label: "نشانی پیش‌فرض", },
    }),
  },
});

/** The point of an address on the map. */
export const addressPositionSchema = z.object({
  lat: z.number().min(addressBounds.lat.minimum)
    .max(addressBounds.lat.maximum),
  lng: z.number().min(addressBounds.lng.minimum)
    .max(addressBounds.lng.maximum),
});

export type AddressPosition = z.infer<typeof addressPositionSchema>;

/** The three fields of the address form and the point on the map. The receiver is the customer. */
const addressFormFields = {
  addressLine: addressEntity.fields.addressLine.schema,
  city: addressEntity.fields.city.schema,
  label: addressEntity.fields.label.schema.optional(),
  /** Null takes the point off; absent leaves it. */
  position: addressPositionSchema.nullable().optional(),
};

export const createAddressInput = z.object({ ...addressFormFields, customer: addressEntity.fields.customer.schema, });

export const updateAddressInput = z.object(addressFormFields).partial();

export const addressSnapshotSchema = z.object({
  recipientFirstName: addressSnapshotFields.recipientFirstName.schema,
  recipientLastName: addressSnapshotFields.recipientLastName.schema,
  recipientPhone: addressSnapshotFields.recipientPhone.schema,
  province: addressSnapshotFields.province.schema,
  city: addressSnapshotFields.city.schema,
  postalCode: addressSnapshotFields.postalCode.schema,
  addressLine: addressSnapshotFields.addressLine.schema,
  plaque: addressSnapshotFields.plaque.schema,
  unit: addressSnapshotFields.unit.schema,
  lat: addressSnapshotFields.lat.schema,
  lng: addressSnapshotFields.lng.schema,
});
