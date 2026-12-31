"use client";

import { Button } from "@heroui/react";

import type { useOrderList } from "./list.feature.client";

export type OrderStatusFilterProps = { filter: ReturnType<typeof useOrderList>["filter"] };

/** One line of buttons, which scrolls on a phone. */
export function OrderStatusFilter({ filter }: OrderStatusFilterProps) {
  return (
    <div
      aria-label="وضعیت سفارش"
      className="hide-scrollbar -mx-4 flex snap-x scroll-px-4 gap-2 overflow-x-auto overscroll-x-contain px-4 sm:mx-0 sm:flex-wrap sm:px-0"
      role="group"
    >
      {filter.options.map(({ label, value }) => (
        <Button
          key={value ?? "all"}
          aria-pressed={value === filter.status}
          className="type-label shrink-0 snap-start"
          onPress={() => filter.choose(value)}
          size="sm"
          variant={value === filter.status ? "primary" : "secondary"}
        >
          {label}
        </Button>
      ))}
    </div>
  );
}
