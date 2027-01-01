"use client";

import { Input, Label, TextField } from "@heroui/react";

export type CheckoutRecipientFieldProps = {
  isDisabled: boolean;
  label: string;
  onChange: (value: string) => void;
  placeholder: string;
  value: string;
};

/** The name of the receiver, for a member who gave none yet. */
export function CheckoutRecipientField({ isDisabled, label, onChange, placeholder, value }: CheckoutRecipientFieldProps) {
  return (
    <TextField className="w-full space-y-1.5" isDisabled={isDisabled} name="checkout-recipient-name" onChange={onChange} value={value}>
      <Label className="text-xs font-bold text-foreground">{label}</Label>
      <Input
        autoComplete="name"
        className="w-full rounded-[16px]! bg-background px-4 text-sm text-foreground"
        placeholder={placeholder}
        variant="secondary"
      />
    </TextField>
  );
}
