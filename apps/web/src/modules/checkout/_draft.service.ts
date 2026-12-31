import * as z from "zod";

import { noteMaxLength } from "./_note.util";

const storageKey = "checkout-draft";

const draftSchema = z.object({
  /** The code that lowers the amounts; empty without one. */
  appliedCode: z.string(),
  /** The text in the field of the code. */
  codeInput: z.string(),
  note: z.string().max(noteMaxLength),
  recipientName: z.string(),
  shippingMethodId: z.string(),
  step: z.enum(["details", "payment"]),
});

const storedSchema = draftSchema.extend({ memberId: z.string() });

export type CheckoutStep = CheckoutDraft["step"];
/** What a member has filled in and not ordered yet. It lives as long as the tab, so a reload or a new sign-in loses nothing. */
export type CheckoutDraft = z.infer<typeof draftSchema>;

/** The draft of this member; null without one, for another member and in a browser without storage. */
export function readCheckoutDraft(memberId: string): CheckoutDraft | null {
  try {
    const stored = storedSchema.safeParse(JSON.parse(window.sessionStorage.getItem(storageKey) ?? "null"));

    if (!stored.success || stored.data.memberId !== memberId) return null;
    const { memberId: _owner, ...draft } = stored.data;

    return draft;
  } catch {
    // No storage, or a broken text in it: the checkout starts empty.
    return null;
  }
}

export function writeCheckoutDraft(memberId: string, draft: CheckoutDraft): void {
  try {
    window.sessionStorage.setItem(storageKey, JSON.stringify({ ...draft, memberId }));
  } catch {
    // Storage is off or full: only a reload loses the draft.
  }
}

/** The draft has become an order. */
export function clearCheckoutDraft(): void {
  try {
    window.sessionStorage.removeItem(storageKey);
  } catch {
    // Without storage there is no draft.
  }
}
