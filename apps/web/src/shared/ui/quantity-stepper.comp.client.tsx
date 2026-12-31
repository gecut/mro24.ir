"use client";

import { Button, Input } from "@heroui/react";
import { cn } from "@heroui/styles";
import {
  AddCircle,
  MinusCircle,
  TrashBinTrash,
} from "@solar-icons/react-perf/category/ui/Linear";
import { useState } from "react";

import {
  clampQuantity,
  draftForTyped,
  formatNumber,
  type QuantityField,
  readTypedQuantity,
  reconcileDraft,
  visibleDraft,
} from "@/shared/lib";

import { useReturnedFocus } from "./returned-focus.hook.client";

export type QuantityStepperProps = {
  /** The width comes from the parent; the buttons share what the number leaves. */
  className?: string;
  /**
   * The buttons take no press but keep the focus. The field stays editable so
   * focus survives a line going pending between two typed digits; callers queue
   * or coalesce changes.
   */
  isPending?: boolean;
  label: string;
  max?: number | null;
  min?: number;
  onChange(value: number): void;
  /** When set, the decrease button at `min` removes the line instead of being disabled. */
  onRemove?: () => void;
  size?: "lg" | "md" | "sm";
  value: number;
};

const heights = {
  lg: "h-control-lg",
  md: "h-control",
  sm: "h-control lg:h-control-sm",
} as const satisfies Record<NonNullable<QuantityStepperProps["size"]>, string>;

const buttonClass = "text-ink-foreground h-full min-h-0 w-full min-w-11 bg-transparent pointer-fine:hover:bg-white/10";

/** The count of a product, black on every surface: less, the number to type over, more. */
export function QuantityStepper({
  className,
  isPending = false,
  label,
  max = null,
  min = 1,
  onChange,
  onRemove,
  size = "md",
  value,
}: QuantityStepperProps) {
  // A press that reaches the last piece disables its own button.
  const place = useReturnedFocus<HTMLDivElement>(isPending);
  // Raw text while the person types, with the committed value it last saw.
  const [storedField, setField] = useState<QuantityField>({
    draft: null,
    value,
  });
  // Every change of the committed value (server cap, button press, rollback)
  // re-checks the draft during render, so the field cannot show stale text.
  const field = reconcileDraft(storedField, value);

  if (field !== storedField) setField(field);
  const shownDraft = visibleDraft(field.draft, value);

  const isAtMin = value <= min;
  const isAtMax = max !== null && value >= max;
  const removes = isAtMin && onRemove !== undefined;

  return (
    <div
      className={cn(
        "bg-ink text-ink-foreground focus-on-accent rounded-soft inline-grid grid-cols-[1fr_auto_1fr] items-center overflow-hidden",
        heights[size],
        className,
      )}
      ref={place}
    >
      <Button
        aria-label={removes ? "حذف از سبد خرید" : "کاهش تعداد"}
        className={buttonClass}
        isDisabled={isAtMin && !removes}
        isIconOnly
        isPending={isPending}
        onPress={() => {
          if (removes) {
            onRemove();
          } else {
            onChange(clampQuantity(value - 1, min, max));
          }
        }}
        variant="ghost"
      >
        {removes ? (
          <TrashBinTrash className="size-5" />
        ) : (
          <MinusCircle className="size-5" />
        )}
      </Button>

      <Input
        aria-label={label}
        className="text-ink-foreground type-body h-full min-h-0 w-10 min-w-0 rounded-none border-0 bg-transparent px-0 text-center font-semibold tabular-nums shadow-none"
        dir="ltr"
        inputMode="numeric"
        onBlur={() => setField({ draft: null, value })}
        onChange={(event) => {
          const typed = readTypedQuantity(event.target.value, min, max);
          setField({ draft: draftForTyped(typed, value), value });

          if (typed.commit !== null) onChange(typed.commit);
        }}
        type="text"
        value={shownDraft ?? formatNumber(value)}
      />

      <Button
        aria-label="افزایش تعداد"
        className={buttonClass}
        isDisabled={isAtMax}
        isIconOnly
        isPending={isPending}
        onPress={() => onChange(clampQuantity(value + 1, min, max))}
        variant="ghost"
      >
        <AddCircle className="size-5" />
      </Button>
    </div>
  );
}
