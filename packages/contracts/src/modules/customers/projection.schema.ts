import { addressEntity, addressPositionSchema, addressSnapshotSchema } from "@repo/schema";
import * as z from "zod";

import { canonicalPhoneSchema } from "../../shared/lib/index";

/**
 * A stored postal code: ten ASCII digits, as the address field normalizes it. Restated because the schema owner
 * (`postalCodeField`) normalizes with a one-way transform, which `z.encodeAsync` cannot run on an output.
 */
const canonicalPostalCode = z.string().regex(/^\d{10}$/u);

export const addressProjectionSchema = z.object({
  recipientFirstName: addressSnapshotSchema.shape.recipientFirstName.optional(),
  recipientLastName: addressSnapshotSchema.shape.recipientLastName.optional(),
  recipientPhone: addressSnapshotSchema.shape.recipientPhone.optional(),
  addressLine: addressSnapshotSchema.shape.addressLine.optional(),
  plaque: addressSnapshotSchema.shape.plaque.optional(),
  unit: addressSnapshotSchema.shape.unit.optional(),
  receiverName: z.string().trim()
    .min(1),
  phone: addressSnapshotSchema.shape.recipientPhone,
  fullAddress: z.string().trim()
    .min(1),
  province: addressSnapshotSchema.shape.province,
  city: addressSnapshotSchema.shape.city,
  postalCode: addressSnapshotSchema.shape.postalCode,
  /** The point on the map; null takes it off, absent leaves it. */
  position: addressPositionSchema.nullable().optional(),
  id: addressEntity.idSchema,
  isDefault: addressEntity.fields.isDefault.schema,
  label: addressEntity.fields.label.schema,
});

/**
 * A stored address as an operation returns it. The input schema normalizes the
 * phone and postal code with one-way transforms, which `z.encodeAsync` cannot
 * run, so the output checks the canonical stored form instead.
 */
export const addressOutputSchema = addressProjectionSchema.extend({
  recipientPhone: canonicalPhoneSchema.optional(),
  phone: canonicalPhoneSchema,
  position: addressPositionSchema.nullable(),
  postalCode: canonicalPostalCode,
});

/** What the map service knows about a point. The customer checks it and writes the rest. */
export const locatedAddressSchema = z.object({
  addressLine: z.string().min(1),
  city: z.string().nullable(),
  province: z.string().nullable(),
});

/**
 * To whom and where a parcel goes, for the staff views only. The address stands in one line, and the mobile
 * stays in its stored form; the panel formats it. A pickup has a receiver, the buyer, and no address.
 */
export const staffReceiverSchema = z.object({
  address: z.string().min(1)
    .nullable(),
  mobile: canonicalPhoneSchema,
  name: z.string().min(1),
  position: addressPositionSchema.nullable(),
  postalCode: canonicalPostalCode.nullable(),
});

export type StaffReceiver = z.infer<typeof staffReceiverSchema>;
