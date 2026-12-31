const prefix = "quick-view:";

export type QuickViewTarget = { slug: string; title: string };

/** The name of the quick view for `useOverlay`. It carries the title too, so the sheet has one before the shop answers. */
export function quickViewOverlay({ slug, title }: QuickViewTarget): string {
  return `${prefix}${encodeURIComponent(slug)}:${title}`;
}

/** The product of an open quick view, else null. */
export function quickViewTarget(overlay: null | string): null | QuickViewTarget {
  if (overlay === null || !overlay.startsWith(prefix)) return null;
  const rest = overlay.slice(prefix.length);
  const end = rest.indexOf(":");

  return { slug: decodeURIComponent(rest.slice(0, end)), title: rest.slice(end + 1) };
}
