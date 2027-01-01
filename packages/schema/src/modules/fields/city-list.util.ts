import type { TextField } from "payload";

import * as z from "zod";

import { field } from "@nexload-sdk/payload-schema";
import { normalizePersianText } from "@nexload-sdk/persian/text";

import type { NativeFieldPayload } from "./_native-payload.types";

import { cityKey } from "./city-key.util";

/** The names of cities as staff write them. A repeated one is stored once, in its first spelling. */
export function cityListField (options: Pick<TextField, "label"> & { admin?: TextField["admin"]; maxLength: number }) {
  return field.native({
    payload: {
      type: "text",
      hasMany: true,
      label: options.label,
      // Drawn like a list to choose from, whose own words would be wrong here.
      admin: { placeholder: "نام شهر را بنویسید", ...options.admin, },
      // The type of `field.native` knows a text of one value only; Payload stores the list in a table of its own.
    } as unknown as NativeFieldPayload<TextField>,
    schema: z.array(z.string().overwrite((name) => normalizePersianText(name))
      .min(1, "نام شهر خالی است.")
      .max(options.maxLength, "نام شهر بیش از اندازه بلند است."))
      .max(200, "بیش از ۲۰۰ شهر نمی‌شود نوشت.")
      .overwrite((names) => [...new Map(names.toReversed().map((name) => [cityKey(name), name])).values()].reverse())
      .nullable(),
  });
}
