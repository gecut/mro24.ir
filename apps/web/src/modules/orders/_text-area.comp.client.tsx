"use client";

import { FieldError, Label, TextArea, TextField } from "@heroui/react";

export type OrderTextAreaProps = {
  error?: string;
  isDisabled?: boolean;
  label: string;
  maxLength: number;
  name: string;
  onChange: (value: string) => void;
  placeholder?: string;
  value: string;
};

export function OrderTextArea({ error, isDisabled = false, label, maxLength, name, onChange, placeholder, value }: OrderTextAreaProps) {
  return (
    <TextField className="w-full space-y-1.5" isDisabled={isDisabled} isInvalid={error !== undefined} name={name}>
      <Label className="text-xs font-bold text-foreground">{label}</Label>
      <TextArea
        className="w-full rounded-lg bg-surface px-4 py-3 text-sm text-foreground placeholder:text-field-placeholder"
        maxLength={maxLength}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        rows={4}
        value={value}
        variant="secondary"
      />
      {error ? <FieldError className="text-xs font-bold text-danger">{error}</FieldError> : null}
    </TextField>
  );
}
