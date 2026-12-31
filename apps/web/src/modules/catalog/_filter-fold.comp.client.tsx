"use client";

import type { ReactNode } from "react";

import { cn } from "@heroui/styles";
import { AltArrowDown } from "@solar-icons/react-perf/category/arrows/Linear";
import { useId, useState } from "react";
import { Button } from "react-aria-components";

import { formatNumber } from "@/shared/lib";

import { type FilterGround, filterRestClass } from "./_filter-chip-look.constants";

type FilterFoldProps = {
  children: ReactNode;
  /** How many choices inside are selected; shown on the row so a closed fold still says what it holds. */
  count?: number;
  defaultOpen?: boolean;
  ground: FilterGround;
  label: string;
};

/** A filter row that folds its choices away: the row names the group and opens only when the visitor asks. */
export function FilterFold({ children, count = 0, defaultOpen = false, ground, label }: FilterFoldProps) {
  const [isOpen, setOpen] = useState(defaultOpen);
  const panelId = useId();

  return (
    <div className="grid gap-2">
      <Button
        aria-controls={panelId}
        aria-expanded={isOpen}
        className={cn("group/fold min-h-control-sm rounded-soft type-body duration-fast data-focus-visible:outline-focus flex w-full cursor-pointer items-center justify-between gap-3 px-3 text-start font-semibold transition-colors outline-none data-focus-visible:outline-2 data-focus-visible:outline-offset-2", filterRestClass[ground])}
        onPress={() => setOpen((open) => !open)}
      >
        <span className="flex min-w-0 items-center gap-2">
          <span className="min-w-0 truncate">{label}</span>
          {count > 0 ? (
            <span className="bg-accent text-accent-foreground type-caption rounded-soft-sm grid min-w-5 place-items-center px-1.5 tabular-nums">
              {formatNumber(count)}
            </span>
          ) : null}
        </span>
        <AltArrowDown
          aria-hidden="true"
          className="duration-fast ease-standard size-4 shrink-0 transition-transform group-aria-expanded/fold:rotate-180"
        />
      </Button>
      <div className="pt-1 pb-2" hidden={!isOpen} id={panelId}>
        {children}
      </div>
    </div>
  );
}
