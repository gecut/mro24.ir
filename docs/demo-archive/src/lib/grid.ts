/**
 * Returns `col-span-2` for the last item of a two-column grid when total count is odd,
 * ensuring an unpaired trailing button stretches cleanly across both columns.
 */
export function getTwoColumnLastSpanClass(
  index: number,
  total: number,
): string {
  return total % 2 === 1 && index === total - 1 ? 'col-span-2' : ''
}
