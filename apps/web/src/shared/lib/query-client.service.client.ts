"use client";

import { QueryClient, type QueryKey } from "@tanstack/react-query";

import { isPublicQueryKey } from "./_public-query.util";
import { signedInEvent } from "./signed-in.util";
import { signedOutEvent } from "./signed-out.util";

/** By window, because code outside React needs the client too, and each test opens a window of its own. */
const clients = new WeakMap<Window, QueryClient>();
const create = () => new QueryClient({ defaultOptions: {
  // `always`: a press without a line fails at once and is never sent later.
  mutations: { networkMode: "always", retry: false },
  queries: { gcTime: 5 * 60_000, networkMode: "always", refetchOnReconnect: false, refetchOnWindowFocus: false, retry: false },
} });

/** The client of this browser window. The server gets a new one each time, so it keeps nothing of a visitor. */
export function shopQueryClient(): QueryClient {
  if (typeof window === "undefined") return create();
  const known = clients.get(window);

  if (known) return known;

  const client = create();
  const personal = { predicate: ({ queryKey }: { queryKey: QueryKey }) => !isPublicQueryKey(queryKey) };
  const forgetPerson = () => {
    void client.cancelQueries(personal);
    client.removeQueries({ ...personal, type: "inactive" });
    void client.resetQueries(personal);
  };
  clients.set(window, client);
  window.addEventListener(signedInEvent, forgetPerson);
  window.addEventListener(signedOutEvent, forgetPerson);

  return client;
}
