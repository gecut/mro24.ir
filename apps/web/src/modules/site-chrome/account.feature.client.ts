"use client";

import { apiQueries, useVisitorQuery } from "@/shared/lib/client";

/** Whether the visitor is signed in, for the parts around every page; false until it is known. */
export function useSiteChromeAccount() {
  // The API client logged a failure; it shows as a guest.
  const { data } = useVisitorQuery({ ...apiQueries.auth.me.queryOptions({ input: {} }), staleTime: 60_000 });

  return { isMember: data !== undefined };
}
