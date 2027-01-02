import { findShown, resultsSelector } from "./_focus-return.util";

/** The room between the end of the site bar and the results after a jump. */
const GAP_PX = 12;

/** How far the page goes for results whose top is above the end of the site bar; null while the top is in view. */
export function jumpToResults(top: number, barEnd: number): null | number {
  return top < barEnd ? top - barEnd - GAP_PX : null;
}

/**
 * Shows new results from their top. Without a glide, because the visitor waited for them. The bar is measured here:
 * `--site-bar-end` follows it only while a message is on the screen.
 */
export function showResultsFromTop(): void {
  const results = findShown(resultsSelector);

  if (!results) return;
  const barEnd = Math.max(0, ...Array.from(document.querySelectorAll("[data-site-bar]"), (bar) => bar.getBoundingClientRect().bottom));
  const jump = jumpToResults(results.getBoundingClientRect().top, barEnd);

  if (jump !== null) window.scrollBy({ behavior: "instant", top: jump });
}
