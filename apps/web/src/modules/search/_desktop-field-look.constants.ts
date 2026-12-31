// The look of the desktop search field, shared by the live field and by the plain one that stands in until it is loaded.

// A light grey plane with no edge and no focus halo, in every state: the caret and the panel under it show the focus.
// The `!` beats HeroUI's own hover and focus-within rules, which draw a 2px halo.
export const desktopFieldGroupClassName =
  "h-control! w-full rounded-soft border-0! [box-shadow:none]! bg-surface-secondary!";

export const desktopFieldInputClassName = "type-body placeholder:text-muted h-full min-w-0 px-3";

export const desktopFieldIconClassName = "text-muted ms-4 size-5 shrink-0";
