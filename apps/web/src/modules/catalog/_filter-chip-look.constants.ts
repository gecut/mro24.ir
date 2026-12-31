/** Where a group of filters stands: on the grey panel of a wide screen, or on the white sheet of a phone. */
export type FilterGround = "panel" | "sheet";

/** A choice that looks like a button. The input inside it stays a checkbox or a radio. */
export const filterChipClass =
  "group data-[selected=true]:bg-accent data-[selected=true]:text-accent-foreground data-[focus-visible=true]:outline-focus min-h-control-sm rounded-soft type-label duration-fast relative inline-flex cursor-pointer items-center justify-center gap-1.5 px-3.5 py-1 text-center transition outline-none select-none active:scale-[0.96] data-[disabled=true]:pointer-events-none data-[disabled=true]:opacity-50 data-[focus-visible=true]:outline-2 data-[focus-visible=true]:outline-offset-2 motion-reduce:active:scale-100";

/** Every chip and box has the ground that its own ground is not. */
export const filterRestClass = {
  panel: "bg-surface pointer-fine:data-[hovered=true]:not-data-[selected=true]:bg-accent-soft",
  sheet: "bg-surface-secondary pointer-fine:data-[hovered=true]:not-data-[selected=true]:bg-surface-tertiary",
} as const satisfies Record<FilterGround, string>;

/** Many chips: they wrap on the panel, and make one row to swipe on a phone. The padding keeps the focus line clear of the clip. */
export const filterRowClass = {
  panel: "flex flex-wrap gap-2",
  sheet: "hide-scrollbar -mx-4 flex gap-2 overflow-x-auto overscroll-x-contain px-4 py-1 [&>*]:shrink-0",
} as const satisfies Record<FilterGround, string>;
