"use client";

import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useReducer, useRef, useState } from "react";

import { apiQueries } from "@/shared/lib/client";

import {
  initialSuggestionStore,
  normalizeSuggestionQuery,
  reduceSuggestions,
  SUGGESTION_LIFETIME_MS,
  type SuggestionState,
} from "./_suggestions.util";

const DEBOUNCE_MS = 180;
const LOADING_AFTER_MS = 300;

const optionsOf = (query: string, pageSize: number) => apiQueries.catalog.listing.queryOptions({ input: { page: 1, pageSize, query } });

/**
 * Words that are no longer asked are aborted by TanStack Query, and an aborted fetch writes no log line. Failed fetches are
 * already logged by the API client, so nothing is logged here. The answers are shared by the fields of the header and the drawer.
 */
export function useSuggestions(raw: string, pageSize: number): SuggestionState {
  const client = useQueryClient();
  const [store, dispatch] = useReducer(reduceSuggestions, initialSuggestionStore);
  const sequence = useRef(0);
  const query = useMemo(() => normalizeSuggestionQuery(raw), [raw]);
  /** The words that the shop is asked for: they follow the typed ones after a pause. */
  const [asked, setAsked] = useState<null | string>(null);
  const isCurrent = query !== null && query === asked;
  const { data, dataUpdatedAt, errorUpdatedAt, isError, isFetching, isPlaceholderData } = useQuery({
    ...optionsOf(asked ?? "", pageSize),
    // Off while words are typed, so words that failed or grew old are asked again when they are typed again.
    enabled: isCurrent,
    placeholderData: keepPreviousData,
    staleTime: SUGGESTION_LIFETIME_MS,
  });

  useEffect(() => {
    if (query !== null) return;
    sequence.current += 1;
    dispatch({ seq: sequence.current, type: "reset" });
  }, [query]);

  useEffect(() => {
    const known = query === null ? undefined : client.getQueryState(optionsOf(query, pageSize).queryKey);
    // Emptied words, and words with a fresh answer, do not wait.
    const isAtOnce = query === null || (known?.status === "success" && Date.now() - known.dataUpdatedAt < SUGGESTION_LIFETIME_MS);
    const timer = setTimeout(() => setAsked(query), isAtOnce ? 0 : DEBOUNCE_MS);

    return () => clearTimeout(timer);
  }, [client, query, pageSize]);

  useEffect(() => {
    if (!isCurrent || !isFetching) return;
    sequence.current += 1;

    const seq = sequence.current;

    dispatch({ seq, type: "started" });
    const timer = setTimeout(() => dispatch({ seq, type: "slow" }), LOADING_AFTER_MS);

    return () => clearTimeout(timer);
  }, [asked, isCurrent, isFetching]);

  const isEmptied = query === null;

  // Also while newer words are typed: the answer for the words asked before still shows.
  useEffect(() => {
    if (isEmptied || asked === null || isFetching || isPlaceholderData) return;
    if (isError) {
      sequence.current += 1;
      dispatch({ query: asked, seq: sequence.current, type: "failed" });
    } else if (data) {
      sequence.current += 1;
      dispatch({ items: data.items, query: asked, seq: sequence.current, total: data.totalItems, type: "loaded" });
    }
  }, [asked, data, dataUpdatedAt, errorUpdatedAt, isEmptied, isError, isFetching, isPlaceholderData]);

  return store.suggestion;
}
