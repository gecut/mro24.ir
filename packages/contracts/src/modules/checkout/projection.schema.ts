import { addressEntity, discountEvaluationResultSchema, shippingMethodEntity } from "@repo/schema";
import * as z from "zod";

import { moneyAmountSchema } from "../../shared/lib/index";
import { addressOutputSchema } from "../customers/index";

/** Where the shop delivers, as the methods of sending name it. */
export const deliveryAreaSchema = z.object({
  cities: z.array(z.string().min(1)).min(1),
  /** The shop delivers to no other city. */
  isClosed: z.boolean(),
});

/**
 * The checkout state for one cart, address, method and code. With no address only a pickup is offered. The shop never
 * chooses a pickup itself, so without another method the selected one is null and shipping is 0.
 */
export const checkoutPreviewSchema = z.object({
  addresses: z.array(addressOutputSchema),
  availableShippingMethods: z.array(z.object({
    deliveryEstimate: shippingMethodEntity.fields.deliveryEstimate.schema,
    description: shippingMethodEntity.fields.description.schema,
    /** How much more to spend for free shipping; null when the method offers none. */
    freeShippingGap: moneyAmountSchema.nullable(),
    id: shippingMethodEntity.idSchema,
    paymentMode: shippingMethodEntity.fields.paymentMode.schema,
    /** The shipping this order would pay with the method. */
    price: moneyAmountSchema,
    provider: shippingMethodEntity.fields.provider.schema,
    title: shippingMethodEntity.fields.title.schema,
  })),
  discountAmount: moneyAmountSchema,
  discountedSubtotal: moneyAmountSchema,
  discountResult: discountEvaluationResultSchema,
  finalAmount: moneyAmountSchema,
  /** A courier with rings waits for the point of the chosen address on the map. */
  needsAddressPoint: z.boolean(),
  selectedAddressId: addressEntity.idSchema.nullable(),
  selectedShippingMethodId: shippingMethodEntity.idSchema.nullable(),
  shippingAmount: moneyAmountSchema,
  subtotal: moneyAmountSchema,
  taxAmount: moneyAmountSchema,
  taxIncludedInPrices: z.boolean(),
});
