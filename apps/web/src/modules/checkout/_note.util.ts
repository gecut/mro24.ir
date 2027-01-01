/** The length of the note for the courier, without the spaces around it. The contract has the same limit. */
export const noteMaxLength = 500;

/** The note as the order takes it; nothing for an empty one. */
export function noteOf(input: string): { note?: string } {
  const note = input.trim();

  return note === "" ? {} : { note };
}
