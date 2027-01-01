"use client";

import { useState } from "react";

/**
 * Counts the openings of a dialog, `0` before the first one. Give it as `key` to a form in the dialog: every opening then
 * starts with an empty form, and the closed one stays as it is while it fades.
 */
export function useOpening(isOpen: boolean): number {
  const [last, setLast] = useState({ count: isOpen ? 1 : 0, isOpen });

  if (last.isOpen !== isOpen) setLast({ count: last.count + (isOpen ? 1 : 0), isOpen });

  return last.count;
}
