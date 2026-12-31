"use client";

import { FieldError, Input, Label, TextField } from "@heroui/react";

export type ProfileFieldProps = {
  autoComplete?: string;
  error?: string;
  inputMode?: "email" | "tel";
  /** Latin text, such as a password: it is typed from the left. */
  isLtr?: boolean;
  label: string;
  name: string;
  onChange: (value: string) => void;
  placeholder?: string;
  type?: "password" | "tel";
  value: string;
};

export function ProfileField({ autoComplete, error, inputMode, isLtr = false, label, name, onChange, placeholder, type, value }: ProfileFieldProps) {
  return (
    <TextField className="w-full space-y-1" isInvalid={error !== undefined} name={name}>
      <Label className="text-xs font-bold text-muted">{label}</Label>
      <Input
        autoComplete={autoComplete}
        className={`w-full rounded-lg bg-background px-4 text-sm text-foreground ${isLtr ? "text-left placeholder:text-right" : ""}`}
        dir={isLtr ? "ltr" : undefined}
        inputMode={inputMode}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        type={type}
        value={value}
        variant="secondary"
      />
      {error === undefined ? null : <FieldError className="text-xs font-bold text-danger">{error}</FieldError>}
    </TextField>
  );
}
