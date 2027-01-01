import type { TextField } from "payload";

import * as z from "zod";

import { field } from "@nexload-sdk/payload-schema";
import { normalizePersianText } from "@nexload-sdk/persian/text";

import type { NativeFieldPayload } from "./_native-payload.types";

type TextListOptions = { description?: string; label: string; maxLength: number; maxRows: number; placeholder: string };

/** Short words that staff type one after the other. A leading # and a repeated word are dropped. */
export function textListField ({ description, label, maxLength, maxRows, placeholder, }: TextListOptions) {
  return field.native({
    payload: {
      type: "text",
      hasMany: true,
      label,
      admin: { placeholder, ...(description ? { description, } : {}), },
      // The type of `field.native` knows a text of one value only; Payload stores the list in a table of its own.
    } as unknown as NativeFieldPayload<TextField>,
    schema: z.array(z.string().overwrite((word) => normalizePersianText(word).replace(/^#+/u, "")
      .trim())
      .min(1)
      .max(maxLength))
      .max(maxRows)
      .overwrite((words) => [...new Set(words)])
      .nullable(),
  });
}
