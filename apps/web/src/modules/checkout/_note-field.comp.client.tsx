import { FormField, FormTextArea, SectionHeader } from "@/shared/ui";

import type { CheckoutPanelFeature } from "./panel.feature.client";

export type CheckoutNoteFieldProps = {
  /** The order is placed or being paid: its note stays. */
  isDisabled: boolean;
  note: CheckoutPanelFeature["note"];
};

/** What the customer writes for the courier. */
export function CheckoutNoteField({ isDisabled, note }: CheckoutNoteFieldProps) {
  return (
    <section className="form-card rounded-surface bg-surface-secondary p-5">
      <SectionHeader title="توضیحات سفارش" />
      <FormField className="mt-4" isDisabled={isDisabled} label="توضیح برای پیک یا بسته‌بندی (اختیاری)" name="note">
        <FormTextArea
          className="min-h-24"
          maxLength={note.maxLength}
          onChange={(event) => note.set(event.target.value)}
          placeholder="مثلاً پیش از رسیدن تماس بگیرید"
          value={note.input}
        />
      </FormField>
    </section>
  );
}
