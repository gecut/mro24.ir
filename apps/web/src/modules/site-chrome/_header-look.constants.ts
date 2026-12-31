// The look of the controls of the header, shared by the live header and by the one that stands in until it is there.

/** A page of the shop in the bar: green while the visitor is on it. */
export const barLinkClassName =
  "h-control rounded-soft type-body duration-fast inline-flex items-center px-3 font-semibold whitespace-nowrap transition-colors pointer-fine:hover:bg-surface-secondary aria-[current=page]:bg-accent aria-[current=page]:text-accent-foreground";

/** A control on a light grey plane. */
export const quietButtonClassName =
  "h-control rounded-soft type-caption bg-surface-secondary text-foreground duration-fast inline-flex cursor-pointer items-center justify-center gap-1.5 font-semibold whitespace-nowrap transition-colors pointer-fine:hover:bg-surface-tertiary";

/** A square control of one icon. */
export const roundButtonClassName =
  "size-control rounded-soft duration-fast grid shrink-0 place-items-center transition-colors";
