/** The results themselves, for a control that is not there any more. */
export const resultsSelector = '[data-focus-key="results"]';

export const isShown = (element: Element) => element.getClientRects().length > 0;

/** Next.js keeps the page before in the document, hidden, so a selector can find a control twice. */
export function findShown(selector: string): HTMLElement | undefined {
  return [...document.querySelectorAll<HTMLElement>(selector)].find(isShown);
}

/** A selector that finds the same control in the next page, by its focus key. */
export function focusSelector(element: Element | null): string {
  return element instanceof HTMLElement && element.dataset.focusKey
    ? `[data-focus-key="${CSS.escape(element.dataset.focusKey)}"]`
    : resultsSelector;
}
