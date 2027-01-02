/** Where the bars of the site (`data-site-bar`) end on the screen, in pixels from its top; 0 once they have left it. */
export function siteBarEnd(): number {
  return Math.max(0, ...Array.from(document.querySelectorAll("[data-site-bar]"), (bar) => bar.getBoundingClientRect().bottom));
}
