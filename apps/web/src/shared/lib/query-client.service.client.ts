"use client";

import { QueryClient, type QueryKey } from "@tanstack/react-query";

import { isPublicQueryKey } from "./_public-query.util";
import { sessionRenewedEvent, signedInEvent } from "./signed-in.util";
import { signedOutEvent } from "./signed-out.util";

/** By window, because code outside React needs the client too, and each test opens a window of its own. */
const clients = new WeakMap<Window, QueryClient>();
/** How often somebody signed in or out, for each client. */
const sessionChanges = new WeakMap<QueryClient, number>();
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
    sessionChanges.set(client, (sessionChanges.get(client) ?? 0) + 1);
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
  // The same person with a new cookie: what is shown stays until the new answer. A reading on its way may carry the old one.
  window.addEventListener(sessionRenewedEvent, () => {
    void client.cancelQueries(personal).then(() => client.invalidateQueries(personal));
  });
  // A sign-out asks nothing: a query is still on until React renders, and a stale cookie would be refused again and again.
  window.addEventListener(signedOutEvent, drop);

  return client;
}

/**
 * For a change: call it when the change starts. The returned function says whether the same person is still there. A
 * sign-in or a sign-out does not stop a change on its way, so a callback that writes into the cache asks first, and writes
 * nothing when not. A renewed session, such as after a new password, is the same person.
 */
export function rememberPerson(): () => boolean {
  const client = shopQueryClient();
  const before = sessionChanges.get(client);

  return () => sessionChanges.get(client) === before;
}
