import { oc } from "@orpc/contract";
import { addressEntity, discountEntity, orderBounds, shippingMethodEntity } from "@repo/schema";
import * as z from "zod";

import { moneyAmountSchema } from "../../shared/lib/index";
import { orderSummarySchema } from "../orders/index";
import { checkoutPreviewSchema, deliveryAreaSchema } from "./projection.schema";

export const checkoutApiContract = {
  /** The cities to choose from in an address; null while the shop limits none. */
  deliveryArea: oc.route({ method: "GET", path: "/checkout/delivery-area", })
    .input(z.object({}))
    .output(deliveryAreaSchema.nullable()),
  placeOrder: oc.route({ method: "POST", path: "/checkout/orders", })
    .input(z.object({
      /** Absent only for a pickup. */
      addressId: addressEntity.idSchema.optional(),
      discountCode: discountEntity.fields.code.schema.optional(),
      /** The `finalAmount` of the preview the customer saw; another total answers `PRICE_CHANGED`. */
      expectedTotal: moneyAmountSchema,
      idempotencyKey: z.uuid(),
      /** For the courier. */
      note: z.string().trim()
        .max(orderBounds.customerNote.maxLength)
        .optional(),
      shippingMethodId: shippingMethodEntity.idSchema,
    }))
    .output(orderSummarySchema),
  preview: oc.route({ method: "POST", path: "/checkout/preview", })
    .input(z.object({
      /** Absent: the default address, else the newest. */
      addressId: addressEntity.idSchema.optional(),
      discountCode: discountEntity.fields.code.schema.optional(),
      shippingMethodId: shippingMethodEntity.idSchema.optional(),
    }))
    .output(checkoutPreviewSchema),
};
