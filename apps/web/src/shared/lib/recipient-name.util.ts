export type RecipientName = { firstName: string; lastName: string };

/** The longest part of a name that the shop takes. */
const partMaxLength = 100;

/** The one field for the whole name as the profile keeps it: the first word, then the rest. Null when one of the two is missing or too long. */
export function recipientNameOf(input: string): null | RecipientName {
  const [firstName = "", ...rest] = input.trim().split(/\s+/u);
  const lastName = rest.join(" ");

  if (lastName === "" || Math.max(firstName.length, lastName.length) > partMaxLength) return null;

  return { firstName, lastName };
}
