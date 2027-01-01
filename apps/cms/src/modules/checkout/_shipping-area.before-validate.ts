import type { CollectionBeforeValidateHook } from "payload";

import { cmsEnv } from "@/shared/lib";

import type { ShippingMethod } from "../../generated/payload-types";

import { courierAreaRefusal } from "./_shipping-area.util";

export const validateCourierArea: CollectionBeforeValidateHook<ShippingMethod> = ({ data, originalDoc, }) => {
  const refused = courierAreaRefusal({ ...originalDoc, ...data, }, cmsEnv.hasNeshanMap);

  if (refused) throw refused;

  return data;
};
