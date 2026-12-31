"use client";

import { Checkbox, CheckboxGroup } from "@heroui/react";
import { cn } from "@heroui/styles";

import type { CatalogFilterValues } from "./_state.util";

import { type FilterGround, filterRestClass } from "./_filter-chip-look.constants";
import { inStockLabel, onSaleLabel } from "./_filter-labels.util";

type Availability = Pick<CatalogFilterValues, "inStock" | "onSale">;

type CatalogAvailabilityFieldsProps = Availability & {
  ground: FilterGround;
  offersSale: boolean;
  onChange: (availability: Availability) => void;
};

function Box({ ground, label, value }: { ground: FilterGround; label: string; value: string }) {
  return (
    <Checkbox className="m-0 w-full" value={value}>
      <Checkbox.Content className={cn("min-h-control rounded-soft type-label w-full gap-2.5 px-3.5", filterRestClass[ground])}>
        <Checkbox.Control>
          <Checkbox.Indicator />
        </Checkbox.Control>
        {label}
      </Checkbox.Content>
    </Checkbox>
  );
}

/** Only what is in stock, and only what is on sale. */
export function CatalogAvailabilityFields({ ground, inStock, offersSale, onChange, onSale }: CatalogAvailabilityFieldsProps) {
  return (
    <CheckboxGroup
      aria-label="موجودی و تخفیف"
      data-base-ui-swipe-ignore
      name="availability"
      onChange={(chosen) => onChange({ inStock: chosen.includes("inStock"), onSale: chosen.includes("onSale") })}
      value={[...(inStock ? ["inStock"] : []), ...(onSale ? ["onSale"] : [])]}
    >
      <div className={cn("grid gap-2", ground === "sheet" && offersSale && "grid-cols-2")}>
        <Box ground={ground} label={inStockLabel} value="inStock" />
        {offersSale ? <Box ground={ground} label={onSaleLabel} value="onSale" /> : null}
      </div>
    </CheckboxGroup>
  );
}
