"use client";

import { ORPCError } from "@orpc/client";
import { CancelledError } from "@tanstack/react-query";

import { apiQueries } from "./api-queries.adapter.client";
import { shopQueryClient } from "./query-client.service.client";
import { visitorHint } from "./visitor-hint.util";

/**
 * The signed-in visitor, from `auth.me`; rejects when signed out. It asks every time, and calls made while one is on its
 * way share it, so the header, the wishlist hearts and a double-run effect cost one request together. A sign-in or a
 * sign-out cancels the call: who waited for it asks again, about who is there now.
 * A visitor who never signed in gets the same answer without a request.
 */
export async function fetchCurrentUser() {
  if (!visitorHint(document.cookie).session) throw new ORPCError("UNAUTHORIZED");
  try {
    return await shopQueryClient().fetchQuery({ ...apiQueries.auth.me.queryOptions({ input: {} }), staleTime: 0 });
  } catch (error) {
    // A change of the session cancels, and so does the last reader that leaves: then one more call is made. Neither
    // repeats itself, as `auth.me` announces no sign-out when it is refused.
    if (error instanceof CancelledError) return fetchCurrentUser();
    throw error;
  }
}
