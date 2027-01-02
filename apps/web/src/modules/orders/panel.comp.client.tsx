"use client";

import { Button } from "@heroui/react";

import type { OrdersPanel as OrdersPanelFeature } from "./panel.feature.client";

import { OrderCard } from "./_card.comp.client";

/** The orders of the member with the filter above them. */
export function OrdersPanel({ panel }: { panel: OrdersPanelFeature }) {
  const { filter, isOpen, linkedId, onChanged, setOpen, shown } = panel;

  return (
    <div className="space-y-4">
      <div className="flex flex-nowrap items-center gap-2 overflow-x-auto rounded-2xl bg-default/60 p-3 scrollbar-none">
        {filter.options.map(({ id, label }) => {
          const isCurrent = filter.current === id;

          return (
            <Button
              key={id}
              aria-pressed={isCurrent}
              className={`shrink-0 whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-bold ${isCurrent ? "" : "bg-background text-foreground"}`}
              onPress={() => filter.choose(id)}
              size="sm"
              variant={isCurrent ? "primary" : "tertiary"}
            >
              {label}
            </Button>
          );
        })}
      </div>

      {shown.length === 0 ? <div className="rounded-2xl bg-default/60 p-8 text-right text-sm text-muted">سفارشی با این وضعیت ندارید.</div> : null}

      <div className="grid grid-cols-1 items-start gap-3 md:grid-cols-2 md:gap-4">
        {shown.map((order) => (
          <OrderCard
            key={order.id}
            isLinked={order.id === linkedId}
            isOpen={isOpen(order.id)}
            onChanged={onChanged}
            onOpenChange={(open) => setOpen(order.id, open)}
            order={order}
          />
        ))}
      </div>
    </div>
  );
}
