"use client";

import { FieldError, Input, TextField } from "@heroui/react";

export type AuthPasswordFieldProps = {
  autoComplete: "current-password" | "new-password";
  autoFocus?: boolean;
  /** Stands under the field; `isInvalid` alone marks it. */
  error?: null | string;
  isInvalid: boolean;
  label: string;
  name: string;
  onChange: (value: string) => void;
  placeholder: string;
  value: string;
};

export function AuthPasswordField({ autoComplete, autoFocus = false, error, isInvalid, label, name, onChange, placeholder, value }: AuthPasswordFieldProps) {
  return (
    <TextField aria-label={label} className="w-full space-y-2 text-center" isInvalid={isInvalid} name={name}>
      <Input
        aria-label={label}
        autoComplete={autoComplete}
        autoFocus={autoFocus}
        className="w-full rounded-xl bg-surface px-4 text-center text-sm font-bold text-foreground placeholder:text-center placeholder:text-field-placeholder"
        dir="ltr"
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        type="password"
        value={value}
        variant="secondary"
      />
      {error ? <FieldError className="block w-full text-center text-xs font-bold text-danger">{error}</FieldError> : null}
    </TextField>
  );
}
