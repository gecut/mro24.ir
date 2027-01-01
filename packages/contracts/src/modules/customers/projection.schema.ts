import { addressEntity, addressPositionSchema, createAddressInput } from "@repo/schema";
import * as z from "zod";

import { canonicalPhoneSchema } from "../../shared/lib/index";

/**
 * A stored postal code: ten ASCII digits, as the address field normalizes it. Restated because the schema owner
 * (`postalCodeField`) normalizes with a one-way transform, which `z.encodeAsync` cannot run on an output.
 */
const canonicalPostalCode = z.string().regex(/^\d{10}$/u);

/** An address as its customer reads it: the three fields of the form and the point on the map. */
export const addressOutputSchema = z.object({
  addressLine: z.string().min(1),
  city: z.string().min(1),
  id: addressEntity.idSchema,
  isDefault: addressEntity.fields.isDefault.schema,
  label: z.string().nullable(),
  position: addressPositionSchema.nullable(),
});

/** The address of an order with its receiver. Staff can add the last four; the customer writes none of them. */
export const orderAddressSchema = addressOutputSchema.pick({ addressLine: true, city: true, position: true, }).extend({
  phone: canonicalPhoneSchema,
  plaque: z.string().nullable(),
  postalCode: canonicalPostalCode.nullable(),
  province: z.string().nullable(),
  receiverName: z.string().min(1),
  unit: z.string().nullable(),
});

/** The fields of the address form, for the create and the change. */
export const addressFormSchema = createAddressInput.omit({ customer: true, });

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

/** The name and the email that a customer keeps in the profile. An empty email takes the stored one off. */
export const profileInputSchema = z.object({
  email: z.union([z.literal(""), z.email().max(320)]).optional(),
  firstName: z.string().trim()
    .min(1)
    .max(100),
  lastName: z.string().trim()
    .min(1)
    .max(100),
});
