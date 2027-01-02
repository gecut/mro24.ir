"use client";

import { QueryClient, type QueryKey } from "@tanstack/react-query";

import { isPublicQueryKey } from "./_public-query.util";
import { signedInEvent } from "./signed-in.util";
import { signedOutEvent } from "./signed-out.util";

/** By window, because code outside React needs the client too, and each test opens a window of its own. */
const clients = new WeakMap<Window, QueryClient>();
// No timer on the server: it would keep the client of a finished render in memory.
const gcTime = () => (typeof window === "undefined" ? Infinity : 5 * 60_000);
const create = () => new QueryClient({ defaultOptions: {
  // `always`: a press without a line fails at once and is never sent later.
  mutations: { networkMode: "always", retry: false },
  queries: { gcTime: gcTime(), networkMode: "always", refetchOnReconnect: false, refetchOnWindowFocus: false, retry: false },
} });

/** The client of this browser window. The server gets a new one each time, so it keeps nothing of a visitor. */
export function shopQueryClient(): QueryClient {
  if (typeof window === "undefined") return create();
  const known = clients.get(window);

  if (known) return known;

  const client = create();
  const personal = { predicate: ({ queryKey }: { queryKey: QueryKey }) => !isPublicQueryKey(queryKey) };
  const drop = () => {
    void client.cancelQueries(personal);
    // Emptied first: a cancelled call that nobody reads would otherwise give its caller the answer that was kept.
    for (const query of client.getQueryCache().findAll(personal)) query.reset();
    // A query that a mounted part turned off counts as inactive, and that part would keep showing what it had.
    client.removeQueries({ predicate: (query) => !isPublicQueryKey(query.queryKey) && query.getObserversCount() === 0 });
  };

  clients.set(window, client);
  // A sign-in asks again, for the new person.
  window.addEventListener(signedInEvent, () => {
    drop();
    void client.resetQueries(personal);
  });
  // A sign-out asks nothing: a query is still on until React renders, and a stale cookie would be refused again and again.
  window.addEventListener(signedOutEvent, drop);

  return client;
}
