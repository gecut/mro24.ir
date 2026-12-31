"use client";

import { Checkbox } from "@heroui/react";
import { cn } from "@heroui/styles";
import { CheckCircle } from "@solar-icons/react-perf/category/ui/Linear";

import { filterChipClass, type FilterGround, filterRestClass } from "./_filter-chip-look.constants";

export type TagChipProps = {
  /** The chip takes its whole grid cell, so a group's chips line up in even columns. */
  fill?: boolean;
  ground?: FilterGround;
  title: string;
  value: string;
};

/**
 * One choice of several as a toggle chip, inside a HeroUI `CheckboxGroup`. HeroUI v3 renders the hidden input only inside
 * `Checkbox.Content`; without it the chip could not be pressed.
 */
export function TagChip({ fill = false, ground = "sheet", title, value }: TagChipProps) {
  return (
    <Checkbox className={fill ? "m-0 w-full" : "m-0"} value={value}>
      {({ isSelected }) => (
        <Checkbox.Content className={cn(filterChipClass, filterRestClass[ground], fill && "w-full")}>
          {isSelected ? (
            <CheckCircle
              aria-hidden="true"
              className="motion-safe:animate-in fade-in zoom-in-75 duration-fast size-3.5 shrink-0"
            />
          ) : null}
          <span className="wrap-anywhere">{title}</span>
        </Checkbox.Content>
      )}
    </Checkbox>
  );
}
