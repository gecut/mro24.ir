"use client";

import type { CSSProperties } from "react";

import { NumberField } from "@heroui/react";
import { AddCircle, MinusCircle } from "@solar-icons/react-perf/category/ui/Linear";

export type QuantityCounterProps = {
  ariaLabel: string;
  className?: string;
  maxValue?: number;
  /** 0 takes the product out of the cart. */
  minValue?: number;
  onChange: (value: number) => void;
  size?: "sm" | "md";
  tone?: "primary" | "secondary";
  value: number;
};

const SIZE_CLASSES = {
  md: "h-11! min-h-11! grid-cols-[1fr_28px_1fr]! sm:h-11! sm:min-h-11! sm:grid-cols-[1fr_40px_1fr]!",
  sm: "h-11! min-h-11! grid-cols-[1fr_28px_1fr]! sm:h-9! sm:min-h-9! sm:grid-cols-[1fr_36px_1fr]!",
} as const;

const DECREMENT_BUTTON_CLASSES = {
  md: "w-full! h-full! justify-start! ps-2! sm:ps-3!",
  sm: "w-full! h-full! justify-start! ps-2.5! sm:ps-3!",
} as const;

const INCREMENT_BUTTON_CLASSES = {
  md: "w-full! h-full! justify-end! pe-2! sm:pe-3!",
  sm: "w-full! h-full! justify-end! pe-2.5! sm:pe-3!",
} as const;

const ICON_SIZE_CLASSES = {
  md: "size-[19px] sm:size-5",
  sm: "size-[18px] sm:size-5",
} as const;

const TONE_GROUP_CLASSES = {
  primary: "bg-primary! text-primary-foreground hover:bg-primary!",
  secondary: "bg-secondary! text-secondary-foreground hover:bg-secondary!",
} as const;

const TONE_TEXT_CLASSES = {
  primary: "text-primary-foreground!",
  secondary: "text-secondary-foreground!",
} as const;

const groupStyle = (tone: "primary" | "secondary") => ({
  "--number-field-group-bg": `var(--${tone})`,
  "--number-field-group-bg-focus": `var(--${tone})`,
  "--number-field-group-bg-hover": `var(--${tone})`,
}) as CSSProperties;

/** The count of a product in the cart, in the place of its button. */
export function QuantityCounter({
  ariaLabel,
  className = "w-full",
  maxValue,
  minValue = 0,
  onChange,
  size = "sm",
  tone = "secondary",
  value,
}: QuantityCounterProps) {
  const foregroundClass = TONE_TEXT_CLASSES[tone];
  const buttonClass = "border-0 bg-transparent! hover:bg-transparent! data-[hovered=true]:bg-transparent!";

  return (
    <NumberField
      aria-label={ariaLabel}
      className={`@container ${className}`}
      maxValue={maxValue}
      minValue={minValue}
      // An emptied field is no answer; React Aria then says NaN.
      onChange={(next) => {
        if (Number.isFinite(next)) onChange(next);
      }}
      step={1}
      value={value}
      variant="secondary"
    >
      <NumberField.Group
        className={`w-full rounded-lg [--field-radius:0.75rem] ${SIZE_CLASSES[size]} ${TONE_GROUP_CLASSES[tone]}`}
        style={groupStyle(tone)}
      >
        <NumberField.DecrementButton aria-label={value <= 1 && minValue === 0 ? "حذف از سبد خرید" : "کاهش تعداد"} className={`${buttonClass} ${DECREMENT_BUTTON_CLASSES[size]} ${foregroundClass}`}>
          <MinusCircle className={ICON_SIZE_CLASSES[size]} />
        </NumberField.DecrementButton>
        <NumberField.Input
          className={`h-full w-full! min-w-0! px-0! py-0! text-center text-xs font-black selection:bg-background/20 sm:text-sm ${foregroundClass}`}
        />
        <NumberField.IncrementButton aria-label="افزایش تعداد" className={`${buttonClass} ${INCREMENT_BUTTON_CLASSES[size]} ${foregroundClass}`}>
          <AddCircle className={ICON_SIZE_CLASSES[size]} />
        </NumberField.IncrementButton>
      </NumberField.Group>
    </NumberField>
  );
}
