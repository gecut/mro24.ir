import { addressEntity, createAddressInput, customerEntity, updateAddressInput } from "@repo/schema";
import * as z from "zod";

import { type CMSOperationsTree, operation } from "@nexload-sdk/payload-operations/contract";

import { canonicalPhoneSchema, commerceOperationErrors } from "../../shared/lib/index";
import { addressOutputSchema, profileInputSchema } from "./projection.schema";

export const customersCmsContract = {
  completeProfile: operation({
    errors: commerceOperationErrors,
    input: profileInputSchema.extend({ customerId: customerEntity.idSchema, }),
    output: z.object({
      customerId: customerEntity.idSchema,
      fullName: z.string().trim()
        .min(1),
    }),
  }),
  createAddress: operation({
    errors: commerceOperationErrors,
    input: createAddressInput,
    output: addressOutputSchema,
  }),
  getSessionProfile: operation({
    errors: commerceOperationErrors,
    input: z.object({ customerId: customerEntity.idSchema, }),
    output: z.object({
      displayName: z.string().trim()
        .min(1)
        .nullable(),
      email: z.string().nullable(),
      firstName: z.string().nullable(),
      /** False for a customer who signs in with codes only. */
      hasPassword: z.boolean(),
      lastName: z.string().nullable(),
      phone: canonicalPhoneSchema,
      profileComplete: z.boolean(),
      userId: customerEntity.idSchema,
    }),
  }),
  listAddresses: operation({
    errors: commerceOperationErrors,
    input: z.object({ customerId: customerEntity.idSchema, }),
    output: z.array(addressOutputSchema),
  }),
  removeAddress: operation({
    errors: commerceOperationErrors,
    input: z.object({
      addressId: addressEntity.idSchema,
      customerId: customerEntity.idSchema,
    }),
    output: z.object({ removed: z.literal(true), }),
  }),
  setDefaultAddress: operation({
    errors: commerceOperationErrors,
    input: z.object({
      addressId: addressEntity.idSchema,
      customerId: customerEntity.idSchema,
    }),
    output: z.object({ addressId: addressEntity.idSchema, }),
  }),
  updateAddress: operation({
    errors: commerceOperationErrors,
    input: z.object({
      addressId: addressEntity.idSchema,
      customerId: customerEntity.idSchema,
      data: updateAddressInput,
    }),
    output: addressOutputSchema,
  }),
} as const satisfies CMSOperationsTree;
