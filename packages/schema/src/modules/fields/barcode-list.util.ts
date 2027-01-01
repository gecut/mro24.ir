import type { TextField } from "payload";

import * as z from "zod";

import { field } from "@nexload-sdk/payload-schema";
import { toEnglishDigits } from "@nexload-sdk/persian/digits";
import { stripInvisible } from "@nexload-sdk/persian/text";

import type { NativeFieldPayload } from "./_native-payload.types";

const BARCODE = /^\d{8,16}$/u;
const INVALID_BARCODE_MESSAGE = "هر بارکد باید ۸ تا ۱۶ رقم باشد.";

/** A barcode as it is stored: Latin digits, without spaces and the marks that a copied number carries. */
export function normalizeBarcode (input: string): string {
  return toEnglishDigits(stripInvisible(input)).replace(/\s/gu, "");
}

/** Whether a normalised text is a barcode. */
export function isBarcode (text: string): boolean {
  return BARCODE.test(text);
}

/** The barcodes of a product as the warehouse prints them. A repeated one is stored once. */
export function barcodeListField (options: Pick<TextField, "access" | "label"> & { description?: string } = {}) {
  return field.native({
    payload: {
      type: "text",
      hasMany: true,
      access: options.access,
      label: options.label,
      admin: {
        className: "ltr-field",
        // The field is drawn like a list to choose from, whose own words would be wrong here.
        placeholder: "بارکد را بنویسید",
        rtl: false,
        ...(options.description ? { description: options.description, } : {}),
      },
      // The type of `field.native` knows a text of one value only; Payload stores the list in a table of its own.
    } as unknown as NativeFieldPayload<TextField>,
    schema: z.array(z.string().overwrite(normalizeBarcode)
      .regex(BARCODE, INVALID_BARCODE_MESSAGE))
      .max(50)
      .overwrite((barcodes) => [...new Set(barcodes)])
      .nullable(),
  });
}
