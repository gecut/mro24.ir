import type { CollectionConfig, Field } from "payload";

import path from "node:path";

import { hiddenUnlessStaff, nobody, quietFileFields, staffOnly } from "@/shared/lib";

import { importableCollections } from "./_datasets.constants";
import { writeImport } from "./_write-import.before-change";
import { checkImportEndpoint } from "./check.endpoint";

const listNames = {
  brands: "برندها",
  categories: "دسته‌بندی‌ها",
  "product-variants": "مدل‌های محصول",
  products: "محصولات",
} as const;

const serverWrites = { access: { create: () => false, update: () => false }, admin: { readOnly: true } };

const fields: Field[] = [
  {
    name: "collectionSlug",
    type: "select",
    label: "فهرست",
    options: importableCollections.map((value) => ({ label: listNames[value as keyof typeof listNames], value })),
    required: true,
  },
  {
    name: "preview",
    type: "ui",
    admin: { components: { Field: "@/admin/data-exchange/import-preview.comp.client#ImportPreview" }, disableListColumn: true },
    label: "تغییرها",
  },
  { name: "importedBy", type: "text", label: "واردکننده", ...serverWrites },
  { name: "updatedCount", type: "number", label: "تغییرکرده", ...serverWrites },
  { name: "createdCount", type: "number", label: "تازه", ...serverWrites },
  // What each row changed, with the value before it, so that a mistake can be found and taken back.
  { name: "changes", type: "json", label: "فهرست تغییرها", ...serverWrites, admin: { hidden: true } },
  // The preview that the person saw; the hook compares it and stores nothing.
  { name: "confirmation", type: "text", admin: { hidden: true }, label: "تأیید پیش‌نمایش", virtual: true },
  ...quietFileFields(),
];

/** The record of a file that came in. It is written once, together with everything that the file changed. */
export function importCollection(collection: CollectionConfig): CollectionConfig {
  return {
    ...collection,
    access: { create: staffOnly, delete: nobody, read: staffOnly, update: nobody },
    admin: {
      ...collection.admin,
      components: {
        edit: { SaveButton: "@/admin/data-exchange/import-button.comp.client#ImportButton" },
      },
      description: "فایل‌هایی که وارد شده‌اند، با مقدار قبل و بعد هر خانه.",
      hidden: hiddenUnlessStaff,
      useAsTitle: "filename",
    },
    defaultSort: "-createdAt",
    endpoints: [checkImportEndpoint],
    fields,
    hooks: {
      ...collection.hooks,
      beforeChange: [writeImport],
      beforeOperation: [({ args, operation, req }) => {
        // Windows names a CSV file after the spreadsheet program.
        if (operation === "create" && req.file?.name.toLowerCase().endsWith(".csv")) req.file.mimetype = "text/csv";

        return args;
      }],
    },
    labels: { plural: "ورود از فایل", singular: "فایل" },
    upload: {
      bulkUpload: false,
      filesRequiredOnCreate: true,
      hideRemoveFile: true,
      mimeTypes: ["text/csv"],
      pasteURL: false,
      staticDir: path.resolve(process.cwd(), "private/imports"),
    },
  };
}
