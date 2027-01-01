"use client";

import { Button } from "@heroui/react";

import { useCatalogListing } from "./listing.feature.client";

export function EmptyResults() {
  const { commit } = useCatalogListing();

  return (
    <div className="space-y-3 rounded-2xl bg-default/60 p-10 text-right">
      <p className="text-sm font-extrabold text-foreground">محصولی با این فیلترها یافت نشد.</p>
      <Button className="rounded-lg px-5 py-2 text-xs font-bold" onPress={() => commit({ type: "reset" })} size="sm" variant="primary">
        نمایش همه کالاها
      </Button>
    </div>
  );
}
