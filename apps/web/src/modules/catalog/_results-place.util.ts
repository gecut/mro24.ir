import { findShown, resultsSelector } from "./_focus-return.util";

/** The room between the end of the site bar and the results after a jump. */
const GAP_PX = 12;

type ResultsPlace = {
  /** Where the bar of the site ends on the screen. */
  barEnd: number;
  /** The bottom of the products, or of the message that there are none. */
  bottom: number;
  /** The top of the results. */
  top: number;
  /** The press turned the page. */
  turnsPage: boolean;
};

/**
 * How far the page goes to show new results from their top; null while the place stays. A turned page is read from its
 * top. After any other press the visitor keeps the control that they pressed, such as a filter far down in the panel,
 * unless nothing of the new results can be seen.
 */
export function jumpToResults({ barEnd, bottom, top, turnsPage }: ResultsPlace): null | number {
  const isOutOfSight = turnsPage ? top < barEnd : bottom <= barEnd;

  return isOutOfSight ? top - barEnd - GAP_PX : null;
}

/**
 * Goes to new results where `jumpToResults` asks for it, without a glide, because the visitor waited for them. The bar
 * is measured here: the CSS variable `--site-bar-end` is written only while a message is on the screen, so it is missing
 * or stale at any other time, and the code that writes it belongs to the look.
 */
export function showNewResults(turnsPage: boolean): void {
  const results = findShown(resultsSelector);
  const body = results?.querySelector("[data-results-body]");

  if (!results || !body) return;
  const barEnd = Math.max(0, ...Array.from(document.querySelectorAll("[data-site-bar]"), (bar) => bar.getBoundingClientRect().bottom));
  const jump = jumpToResults({ barEnd, bottom: body.getBoundingClientRect().bottom, top: results.getBoundingClientRect().top, turnsPage });

  if (jump !== null) window.scrollBy({ behavior: "instant", top: jump });
}
