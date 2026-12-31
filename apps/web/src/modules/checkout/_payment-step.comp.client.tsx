"use client";

import type { ReactNode } from "react";

import { Button } from "@heroui/react";
import { MapPointAdd } from "@solar-icons/react-perf/category/map/Linear";

import type { CheckoutPanelFeature } from "./panel.feature.client";

import { groupedMobile } from "./_grouped-mobile.util";
import { CheckoutRecipientField } from "./_recipient-field.comp.client";

export type CheckoutPaymentStepProps = Pick<CheckoutPanelFeature, "address" | "recipient" | "shipping" | "step"> & {
  canChoose: boolean;
  onAddAddress: () => void;
};

type FactProps = { children: ReactNode; isWide?: boolean; label: string };

function Fact({ children, isWide = false, label }: FactProps) {
  return (
    <div className={`rounded-[16px] bg-background p-3.5 ${isWide ? "sm:col-span-2" : ""}`}>
      <span className="text-muted">{label}: </span>
      {children}
    </div>
  );
}

/** The second step: everything that the order will hold, before the gateway. */
export function CheckoutPaymentStep({ address, canChoose, onAddAddress, recipient, shipping, step }: CheckoutPaymentStepProps) {
  return (
    <section className="space-y-5 rounded-3xl bg-default/60 p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="space-y-1">
          <span className="inline-block rounded-lg bg-primary px-3 py-1 text-[11px] font-bold text-primary-foreground">مرحله نهایی پرداخت</span>
          <h2 className="text-base font-extrabold text-foreground">بررسی نهایی و تایید پرداخت</h2>
        </div>
        <Button
          className="rounded-lg bg-background px-3.5 py-2 text-xs font-bold text-foreground"
          isDisabled={!canChoose}
          onPress={step.edit}
          size="sm"
          variant="tertiary"
        >
          ویرایش اطلاعات ارسال
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
        <Fact label="نام تحویل‌گیرنده">
          <span className="font-bold text-foreground">{recipient.name ?? (recipient.input.trim() || "تکمیل نشده")}</span>
        </Fact>
        <Fact label="شماره تماس">
          <span className="inline-block font-bold text-foreground tabular-nums" dir="ltr">
            {groupedMobile(recipient.phone)}
          </span>
        </Fact>
        {shipping.isPickup ? null : (
          <Fact isWide label="آدرس تحویل">
            <span className="font-bold text-foreground">{address.selected?.addressLine ?? "آدرسی انتخاب نشده است"}</span>
          </Fact>
        )}
        <Fact isWide label="روش ارسال">
          <span className="font-bold text-foreground">{shipping.selected?.title ?? shipping.problem}</span>
        </Fact>
      </div>

      {recipient.name === null ? (
        <CheckoutRecipientField
          isDisabled={!canChoose}
          label="تکمیل نام و نام خانوادگی تحویل‌گیرنده"
          onChange={recipient.setInput}
          placeholder="نام و نام خانوادگی خود را وارد کنید"
          value={recipient.input}
        />
      ) : null}

      {address.selected === undefined && !shipping.isPickup ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[16px] bg-background p-4">
          <p className="text-xs font-bold text-muted">برای تکمیل سفارش، ابتدا آدرس تحویل خود را ثبت کنید.</p>
          <Button className="rounded-lg px-3.5 py-2 text-xs font-bold" isDisabled={!canChoose} onPress={onAddAddress} size="sm" variant="primary">
            <MapPointAdd size={16} />
            ثبت آدرس تحویل
          </Button>
        </div>
      ) : null}
    </section>
  );
}
