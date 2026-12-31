import { oc } from "@orpc/contract";
import { addressEntity, addressPositionSchema, customerEntity } from "@repo/schema";
import * as z from "zod";

import { emptyInputSchema } from "../../shared/lib/index";
import { addressFormSchema, addressOutputSchema, locatedAddressSchema, profileInputSchema } from "./projection.schema";

const profileNameOutputSchema = z.object({
  customerId: customerEntity.idSchema,
  fullName: z.string().trim()
    .min(1),
});

export const customersApiContract = {
  completeProfile: oc.route({ method: "POST", path: "/customers/profile", })
    .input(profileInputSchema)
    .output(profileNameOutputSchema),
  createAddress: oc.route({ method: "POST", path: "/customers/addresses", })
    .input(addressFormSchema)
    .output(addressOutputSchema),
  listAddresses: oc.route({ method: "GET", path: "/customers/addresses", })
    .input(emptyInputSchema)
    .output(z.array(addressOutputSchema)),
  /** The address of a point on the map; a POST, because a point must not stand in the logs of an address. Null when the map service is off, fails or does not know the point. */
  locateAddress: oc.route({ method: "POST", path: "/customers/address-at", })
    .input(addressPositionSchema)
    .output(z.object({ located: locatedAddressSchema.nullable(), })),
  removeAddress: oc.route({ method: "DELETE", path: "/customers/addresses/{addressId}", })
    .input(z.object({ addressId: addressEntity.idSchema, }))
    .output(z.object({ removed: z.literal(true), })),
  setDefaultAddress: oc.route({
    method: "POST",
    path: "/customers/addresses/{addressId}/default",
  })
    .input(z.object({ addressId: addressEntity.idSchema, }))
    .output(z.object({ addressId: addressEntity.idSchema, })),
  updateAddress: oc.route({ method: "PATCH", path: "/customers/addresses/{addressId}", })
    .input(addressFormSchema.partial()
      .extend({ addressId: addressEntity.idSchema, }))
    .output(addressOutputSchema),
  updateProfile: oc.route({ method: "PATCH", path: "/customers/profile", })
    .input(profileInputSchema)
    .output(profileNameOutputSchema),
};
