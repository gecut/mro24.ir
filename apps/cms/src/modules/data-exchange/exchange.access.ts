import { isAdmin, isStaff } from "@/shared/lib";

import type { ExchangeCollection } from "./dataset.types";

import { datasets, exchangeCollections, importableCollections } from "./_datasets.constants";

/** The collection that a request names, if this person may take it out of the panel; null otherwise. */
export function exportableFor(user: unknown, name: unknown): ExchangeCollection | null {
  const collection = exchangeCollections.find((known) => known === name);

  if (!collection) return null;
  const isAllowed = datasets[collection].access === "admin" ? isAdmin(user) : isStaff(user);

  return isAllowed ? collection : null;
}

/** The collection that a request names, if this person may write it from a file; null otherwise. */
export function importableFor(user: unknown, name: unknown): ExchangeCollection | null {
  const collection = exportableFor(user, name);

  return collection !== null && importableCollections.includes(collection) ? collection : null;
}
