"use client";

import { CheckboxGroup } from "@heroui/react";

import type { AwaitedCatalogFacets } from "./awaited.types";

import { type FilterGround } from "./_filter-chip-look.constants";
import { FilterFold } from "./_filter-fold.comp.client";
import { TagChip } from "./_tag-chip.comp.client";
import { tagFilterGroups } from "./_tag-groups.util";

type CatalogTagFieldsProps = {
  ground: FilterGround;
  onChange: (tags: string[]) => void;
  selectedTags: string[];
  tags: AwaitedCatalogFacets["tags"];
};

/**
 * The feature filter: one fold per tag group, so a visitor scans a few named rows instead of one wall of chips.
 * Promotional tags are not filters here; they show as quick chips under the toolbar. One checkbox group spans every
 * fold, so a selection made by those chips survives a change made here. A shop without such tags shows nothing.
 */
export function CatalogTagFields({ ground, onChange, selectedTags, tags }: CatalogTagFieldsProps) {
  const groups = tagFilterGroups(tags, selectedTags, { startClosed: ground === "sheet" });

  return (
    <CheckboxGroup
      aria-label="ویژگی‌ها"
      className="grid gap-2"
      data-base-ui-swipe-ignore
      name="tag"
      onChange={onChange}
      value={selectedTags}
    >
      {groups.map((group) => (
        <FilterFold
          key={group.group}
          count={group.selectedCount}
          defaultOpen={group.defaultOpen}
          ground={ground}
          label={group.label}
        >
          <div className="grid grid-cols-2 gap-2">
            {group.tags.map((tag) => (
              <TagChip key={tag.slug} fill ground={ground} title={tag.title} value={tag.slug} />
            ))}
          </div>
        </FilterFold>
      ))}
    </CheckboxGroup>
  );
}
