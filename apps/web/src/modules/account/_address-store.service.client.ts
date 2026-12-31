"use client";

import type { AccountAddress } from "./profile.types";

/**
 * The addresses of the member, one list for the header and the dashboard: a choice in one shows in the other. Null while
 * nothing is known. It is empty again when nobody looks at it, and it is never filled on the server.
 */
let addresses: AccountAddress[] | null = null;
/** Counts the changes, so an answer that was on its way before one is known to be too old. */
let revision = 0;
const listeners = new Set<() => void>();

export const readAddressStore = () => addresses;
export const addressStoreRevision = () => revision;

export function writeAddressStore(next: AccountAddress[] | null): void {
  addresses = next;
  revision += 1;
  for (const listener of listeners) listener();
}

export function subscribeAddressStore(listener: () => void): () => void {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) addresses = null;
  };
}
