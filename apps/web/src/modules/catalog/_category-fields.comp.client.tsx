"use client";

import { Radio, RadioGroup } from "@heroui/react";
import { cn } from "@heroui/styles";

import { categoryTree } from "@/shared/lib";

import type { AwaitedCatalogFacets } from "./awaited.types";

import { filterChipClass, type FilterGround, filterRestClass, filterRowClass } from "./_filter-chip-look.constants";

type CatalogCategoryFieldsProps = {
  categories: AwaitedCatalogFacets["categories"];
  ground: FilterGround;
  onChange: (category: null | string) => void;
  /** The selected category slug; null is the whole shop. */
  value: null | string;
};

// The empty value stands for "every category": a radio needs a string.
const allValue = "";

/**
 * One choice from the two-level tree of categories. The families are always there; the children of a family come up in a
 * second row when the family or one of its children is chosen.
 */
export function CatalogCategoryFields({ categories, ground, onChange, value }: CatalogCategoryFieldsProps) {
  if (categories.length === 0) return null;

  const families = categoryTree(categories);
  const chosen = families.find(({ children, slug }) => slug === value || children.some((child) => child.slug === value));

  return (
    <RadioGroup
      aria-label="دسته‌بندی"
      className="gap-2"
      data-base-ui-swipe-ignore
      // No name: Next.js keeps an older listing hidden in the document, and radios of one name share one choice.
      onChange={(next) => onChange(next === allValue ? null : next)}
      value={value ?? allValue}
    >
      <div className={filterRowClass[ground]}>
        <CategoryChip ground={ground} label="همه دسته‌بندی‌ها" value={allValue} />
        {families.map((family) => (
          <CategoryChip key={family.slug} ground={ground} label={family.title} value={family.slug} />
        ))}
      </div>
      {chosen && chosen.children.length > 0 ? (
        <div aria-label={`دسته‌های ${chosen.title}`} className={filterRowClass[ground]} role="group">
          {chosen.children.map((child) => (
            <CategoryChip key={child.slug} ground={ground} label={child.title} value={child.slug} />
          ))}
        </div>
      ) : null}
    </RadioGroup>
  );
}

function CategoryChip({ ground, label, value }: { ground: FilterGround; label: string; value: string }) {
  return (
    <Radio className="m-0" value={value}>
      <Radio.Content className={cn(filterChipClass, filterRestClass[ground])}>
        <span className="wrap-anywhere">{label}</span>
      </Radio.Content>
    </Radio>
  );
}
