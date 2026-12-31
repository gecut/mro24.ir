"use client";

import { Button } from "@heroui/react";
import { useRef } from "react";

import { DrawerSheet } from "@/shared/ui";

import type { CatalogDrawerProps } from "./_drawer.types";

import { useCatalogDraft } from "./_filter-draft.provider.client";
import { CatalogFilterFields } from "./_filter-fields.comp.client";
import { useCatalogData } from "./listing.feature.client";

/** Every filter in one sheet; nothing counts before the visitor asks for the results. */
export function CatalogFilterDrawer({ close, open, finish }: CatalogDrawerProps) {
  const { facets } = useCatalogData();
  const { draft, offersSale, update, clear, apply } = useCatalogDraft();
  const applyAfterClose = useRef(false);
  const complete = (nextOpen: boolean) => {
    if (!nextOpen && applyAfterClose.current) {
      applyAfterClose.current = false;
      apply();
    }
    finish(nextOpen);
  };

  return (
    <DrawerSheet
      footer={
        <div className="flex flex-row-reverse gap-2">
          <Button
            className="flex-1"
            onPress={() => {
              applyAfterClose.current = true;
              close();
            }}
            variant="primary"
          >
            نمایش نتایج
          </Button>
          <Button className="bg-ink text-ink-foreground" onPress={clear} variant="ghost">
            پاک کردن
          </Button>
        </div>
      }
      onOpenChange={(open) => {
        if (!open) close();
      }}
      onOpenChangeComplete={complete}
      open={open}
      title="فیلترهای فروشگاه"
    >
      <CatalogFilterFields
        facets={facets}
        ground="sheet"
        offersSale={offersSale}
        onChange={update}
        onPriceChange={update}
        price={draft}
        values={draft}
      />
    </DrawerSheet>
  );
}
