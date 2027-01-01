"use client";

import { Button, Label, TextArea, TextField } from "@heroui/react";
import { MapPointAdd } from "@solar-icons/react-perf/category/map/Linear";
import { Notes } from "@solar-icons/react-perf/category/notes/Linear";

import type { CheckoutPanelFeature } from "./panel.feature.client";

import { groupedMobile } from "./_grouped-mobile.util";
import { CheckoutRecipientField } from "./_recipient-field.comp.client";
import { CheckoutShippingOptions } from "./_shipping-options.comp.client";

export type CheckoutDetailsStepProps = Pick<CheckoutPanelFeature, "address" | "note" | "recipient" | "shipping"> & {
  canChoose: boolean;
  methods: NonNullable<CheckoutPanelFeature["preview"]>["availableShippingMethods"];
  onAddAddress: () => void;
};

/** The first step: who gets the goods, where, how, and a note for the courier. */
export function CheckoutDetailsStep({ address, canChoose, methods, note, onAddAddress, recipient, shipping }: CheckoutDetailsStepProps) {
  return (
    <>
      <section className="space-y-5 rounded-3xl bg-default/60 p-5">
        <div className="space-y-3">
          <h2 className="text-base font-extrabold text-foreground">اطلاعات کاربر</h2>
          <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
            {recipient.name === null ? (
              <>
                <CheckoutRecipientField
                  isDisabled={!canChoose}
                  label="نام و نام خانوادگی تحویل‌گیرنده"
                  onChange={recipient.setInput}
                  placeholder="مثلاً علی رضایی"
                  value={recipient.input}
                />
                <div className="flex flex-col justify-center rounded-[16px] bg-background p-3.5">
                  <span className="text-muted">شماره موبایل تاییدشده</span>
                  <span className="mt-1 inline-block text-right font-bold text-foreground tabular-nums" dir="ltr">
                    {groupedMobile(recipient.phone)}
                  </span>
                </div>
              </>
            ) : (
              <>
                <div className="rounded-[16px] bg-background p-3.5">
                  <span className="text-muted">نام تحویل‌گیرنده: </span>
                  <span className="font-bold text-foreground">{recipient.name}</span>
                </div>
                <div className="rounded-[16px] bg-background p-3.5">
                  <span className="text-muted">شماره تماس: </span>
                  <span className="inline-block font-bold text-foreground tabular-nums" dir="ltr">
                    {groupedMobile(recipient.phone)}
                  </span>
                </div>
              </>
            )}
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-extrabold text-foreground">انتخاب یا ثبت آدرس</h2>
            <Button className="rounded-lg px-3.5 py-2 text-xs font-bold" isDisabled={!canChoose} onPress={onAddAddress} size="sm" variant="primary">
              <MapPointAdd size={16} />
              ثبت آدرس جدید
            </Button>
          </div>

          {address.options.length > 0 ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {address.options.map((option) => {
                const isSelected = String(option.id) === address.id;

                return (
                  <button
                    key={option.id}
                    aria-pressed={isSelected}
                    className={`rounded-[16px] p-4 text-right transition-colors ${
                      isSelected ? "bg-primary text-primary-foreground" : "bg-background text-foreground hover:bg-default/30"
                    }`}
                    disabled={!canChoose}
                    onClick={() => address.choose(String(option.id))}
                    type="button"
                  >
                    <span className="block text-xs font-extrabold">{[option.label, option.city].filter(Boolean).join(" — ")}</span>
                    <span className={`mt-1 block text-[11px] ${isSelected ? "text-surface-secondary" : "text-muted"}`}>{option.addressLine}</span>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="rounded-[16px] bg-background p-4 text-xs text-muted">
              هنوز آدرسی ثبت نکرده‌اید. برای ادامه، یک آدرس تحویل ثبت کنید.
            </div>
          )}
        </div>
      </section>

      <CheckoutShippingOptions
        isDisabled={!canChoose}
        methods={methods}
        onChange={shipping.choose}
        problem={shipping.problem}
        value={shipping.id}
      />

      <section className="space-y-3 rounded-3xl bg-default/60 p-5">
        <div className="flex items-center gap-2">
          <span className="flex size-8 items-center justify-center rounded-[16px] bg-primary text-primary-foreground">
            <Notes size={16} />
          </span>
          <h2 className="text-base font-extrabold text-foreground">توضیحات اضافه سفارش</h2>
        </div>

        <TextField className="w-full space-y-1.5" isDisabled={!canChoose} name="checkout-notes" onChange={note.set} value={note.input}>
          <Label className="text-xs font-bold text-muted">توضیحات تکمیلی برای پیک یا بسته‌بندی (اختیاری)</Label>
          <TextArea
            className="w-full rounded-[16px]! bg-background px-4 py-3 text-sm text-foreground placeholder:text-field-placeholder"
            maxLength={note.maxLength}
            placeholder="مثلاً پیش از رسیدن تماس بگیرید، زنگ واحد ۴، یا درخواست بسته‌بندی جداگانه لبنیات..."
            rows={3}
            variant="secondary"
          />
        </TextField>
      </section>
    </>
  );
}
