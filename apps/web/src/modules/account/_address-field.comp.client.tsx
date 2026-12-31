"use client";

import { Input, Label, TextField } from "@heroui/react";

export type AddressFieldProps = {
  label: string;
  name: string;
  onChange: (value: string) => void;
  placeholder: string;
  value: string;
};

export function AddressField({ label, name, onChange, placeholder, value }: AddressFieldProps) {
  return (
    <TextField className="w-full space-y-1" name={name}>
      <Label className="text-[11px] font-bold text-foreground sm:text-xs">{label}</Label>
      <Input
        className="w-full rounded-lg bg-background px-3 text-xs text-foreground sm:px-4 sm:text-sm"
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        value={value}
        variant="secondary"
      />
    </TextField>
  );
}
