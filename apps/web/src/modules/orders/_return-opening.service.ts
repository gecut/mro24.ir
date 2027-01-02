import type { ReturnOptions } from "./_api.types";

import { returnRefusalText } from "./_return-draft.util";

/** What a press on the button for a return leads to. `unread`: the options could not be read. */
export type ReturnOpening =
  { kind: "form" } | { kind: "refused"; message: string } | { kind: "unread" };

/**
 * Decides whether the form can open. `readOptions` asks the server every time, because a return may have become
 * impossible since the last press; it answers null when it fails.
 */
export async function openReturn(
  readOptions: () => Promise<null | ReturnOptions>,
): Promise<ReturnOpening> {
  const current = await readOptions();

  if (!current) return { kind: "unread" };
  if (current.refusal === null) return { kind: "form" };

  return {
    kind: "refused",
    // A shop without returns says nothing on the page, but a pressed button needs an answer.
    message:
      returnRefusalText(current) ??
      "فروشگاه فعلاً درخواست بازگرداندن کالا نمی‌پذیرد.",
  };
}
