"use client";

import { type DefaultError, type QueryKey, useQuery, type UseQueryOptions, type UseQueryResult } from "@tanstack/react-query";
import { useSyncExternalStore } from "react";

import { signedInEvent } from "./signed-in.util";
import { signedOutEvent } from "./signed-out.util";
import { visitorHint } from "./visitor-hint.util";

function subscribe(listener: () => void) {
  window.addEventListener(signedInEvent, listener);
  window.addEventListener(signedOutEvent, listener);

  return () => {
    window.removeEventListener(signedInEvent, listener);
    window.removeEventListener(signedOutEvent, listener);
  };
}

const isGuest = () => !visitorHint(document.cookie).session;

/**
 * A query about the visitor. `data` is undefined and nothing is asked before hydration and for a known guest. The server
 * and a part that hydrates late say "guest", so they draw what the server drew, and then the data.
 * `refetch` asks even for a guest: offer it only with `isError`.
 */
export function useVisitorQuery<TData, TError = DefaultError, TSelected = TData, TKey extends QueryKey = QueryKey>(
  options: Omit<UseQueryOptions<TData, TError, TSelected, TKey>, "enabled"> & { enabled?: boolean },
): Pick<UseQueryResult<TSelected, TError>, "data" | "isError" | "refetch"> {
  const isUnknown = useSyncExternalStore(subscribe, isGuest, () => true);
  const query = useQuery({ ...options, enabled: !isUnknown && options.enabled !== false });

  return { data: isUnknown ? undefined : query.data, isError: !isUnknown && query.isError, refetch: query.refetch };
}
