/** The class of the last of an odd number of buttons in two columns: it takes both. */
export function lastSpanClass(index: number, total: number): string {
  return total % 2 === 1 && index === total - 1 ? "col-span-2" : "";
}
