/** A page number, or `null` where the list skips one or more pages. */
export type PageListItem = number | null;

/** With this many pages or fewer, every page has its own number. */
const maximumListedPages = 8;

/**
 * The pages a pagination shows: all of them, and in a long list the first, the last, the current page and its two
 * neighbours, with `null` where pages are skipped.
 */
export function listedPages(currentPage: number, totalPages: number): PageListItem[] {
  if (totalPages <= maximumListedPages) return Array.from({ length: totalPages }, (_, index) => index + 1);
  const pages = [...new Set([1, currentPage - 1, currentPage, currentPage + 1, totalPages])]
    .filter((page) => page >= 1 && page <= totalPages)
    .sort((left, right) => left - right);

  return pages.flatMap((page, index) => {
    const previous = pages[index - 1];

    return previous !== undefined && page - previous > 1 ? [null, page] : [page];
  });
}

type LinkClick = { altKey: boolean; button: number; ctrlKey: boolean; metaKey: boolean; shiftKey: boolean };

/** A plain primary click. Any other one belongs to the browser, so it can still open a new tab. */
export function isPlainClick({ altKey, button, ctrlKey, metaKey, shiftKey }: LinkClick): boolean {
  return button === 0 && !altKey && !ctrlKey && !metaKey && !shiftKey;
}
