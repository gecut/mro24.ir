"use client";

import { FieldError, Input, Label, TextField } from "@heroui/react";
import { Card } from "@solar-icons/react-perf/category/money/Linear";

import { BottomSheet, showToast } from "@/shared/ui";

import type { OrderDetail } from "./_api.types";

import { OrderChoices } from "./_choices.comp.client";
import { OrderSheetFooter } from "./_sheet-footer.comp.client";
import { useOrderRefundDestination } from "./refund-destination.feature.client";

export type RefundDestinationSheetProps = {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  /** Reads the order again. */
  onSubmitted: () => Promise<void>;
  order: Pick<OrderDetail, "id" | "number" | "refunds">;
};

type FieldProps = { error?: string; inputMode?: "numeric"; isLtr?: boolean; label: string; name: string; onChange: (value: string) => void; value: string };

function Field({ error, inputMode, isLtr = false, label, name, onChange, value }: FieldProps) {
  return (
    <TextField className="w-full space-y-1.5" isInvalid={error !== undefined} name={name}>
      <Label className="text-xs font-bold text-foreground">{label}</Label>
      <Input
        className={`w-full rounded-lg bg-surface px-4 text-sm text-foreground ${isLtr ? "text-left" : ""}`}
        dir={isLtr ? "ltr" : undefined}
        inputMode={inputMode}
        onChange={(event) => onChange(event.target.value)}
        value={value}
        variant="secondary"
      />
      {error ? <FieldError className="text-xs font-bold text-danger">{error}</FieldError> : null}
    </TextField>
  );
}

/** Asks the customer where the money of the order should go back to. */
export function RefundDestinationSheet({ isOpen, onOpenChange, onSubmitted, order }: RefundDestinationSheetProps) {
  const { errors, explanation, isPending, setHolderName, setKind, setValue, submit, values } = useOrderRefundDestination({
    onSubmitted: async () => {
      onOpenChange(false);
      await onSubmitted();
    },
    orderId: order.id,
    refunds: order.refunds,
    tell: showToast,
  });
  const isSheba = values.kind === "sheba";

  return (
    <BottomSheet
      closeAriaLabel="بستن فرم اطلاعات حساب"
      description={explanation}
      footer={
        <OrderSheetFooter
          closeLabel="انصراف"
          confirm={{ isDisabled: isPending, label: isPending ? "در حال ثبت..." : "ثبت اطلاعات حساب", onPress: () => void submit() }}
          onClose={() => onOpenChange(false)}
        />
      }
      fullHeight
      icon={<Card size={17} />}
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      size="sm"
      title={`حساب بازگشت وجه سفارش ${order.number}`}
    >
      <div className="space-y-4">
        <OrderChoices
          isDisabled={isPending}
          label="نوع حساب"
          onChange={setKind}
          options={[
            { id: "sheba", label: "شماره شبا" },
            { id: "cardNumber", label: "شماره کارت" },
          ]}
          value={values.kind}
        />
        <Field
          error={errors.value}
          inputMode={isSheba ? undefined : "numeric"}
          isLtr
          label={isSheba ? "شماره شبا" : "شماره کارت"}
          name="refund-destination-value"
          onChange={setValue}
          value={values.value}
        />
        <Field error={errors.holderName} label="نام صاحب حساب" name="refund-destination-holder" onChange={setHolderName} value={values.holderName} />
      </div>
    </BottomSheet>
  );
}
