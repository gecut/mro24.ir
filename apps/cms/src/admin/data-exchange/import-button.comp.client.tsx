"use client";

import { FormSubmit, useDocumentInfo, useField, useForm } from "@payloadcms/ui";

/** Saves only what the preview showed: without a clean preview the button waits, and the server refuses as well. */
export function ImportButton() {
  const { id } = useDocumentInfo();
  const { value: confirmation } = useField<null | string>({ path: "confirmation" });
  const { submit } = useForm();

  if (id !== undefined) return null;

  return (
    <FormSubmit buttonId="action-save" disabled={!confirmation} onClick={() => void submit()} size="medium" type="button">
      ثبت تغییرها
    </FormSubmit>
  );
}
