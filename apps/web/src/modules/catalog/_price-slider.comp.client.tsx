"use client";

import { Label, Slider } from "@heroui/react";

import { formatNumber } from "@/shared/lib";
import { Price } from "@/shared/ui";

import type { CatalogFilters } from "./filters.feature.client";

type PriceSliderProps = { className: string; price: CatalogFilters["price"] };

export function PriceSlider({ className, price: { change, maximum, step, values } }: PriceSliderProps) {
  const [from, to] = values;

  return (
    <div className={`space-y-3 rounded-lg p-3 ${className}`}>
      <Slider
        className="w-full gap-2.5"
        maxValue={maximum}
        minValue={0}
        onChange={(next) => {
          if (Array.isArray(next)) change([next[0] ?? 0, next[1] ?? maximum]);
        }}
        step={step}
        value={values}
      >
        <Label className="text-xs font-extrabold text-foreground">بازه قیمت</Label>
        <Slider.Output className="text-[11px] font-bold text-primary tabular-nums">
          {() => (
            <span>
              {formatNumber(from)} تا {formatNumber(to)}
            </span>
          )}
        </Slider.Output>
        <Slider.Track className="bg-surface-secondary">
          {({ state }) => (
            <>
              <Slider.Fill />
              {state.values.map((_, index) => (
                <Slider.Thumb key={index} aria-label={index === 0 ? "حداقل قیمت" : "حداکثر قیمت"} index={index} />
              ))}
            </>
          )}
        </Slider.Track>
      </Slider>

      <div className="flex items-center justify-between gap-2 text-[11px] font-bold text-muted">
        <span className="inline-flex items-center gap-1">
          از <Price amount={from} className="text-foreground" />
        </span>
        <span className="inline-flex items-center gap-1">
          تا <Price amount={to} className="text-foreground" />
        </span>
      </div>
    </div>
  );
}
