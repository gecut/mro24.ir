"use client";

import { ORPCError } from "@orpc/client";
import { MutationObserver, type QueryClient, type QueryKey } from "@tanstack/react-query";
import { useEffect, useSyncExternalStore } from "react";

import { apiQueries } from "./api-queries.adapter.client";
import { browserApi } from "./api.adapter.client";
import { fetchCurrentUser } from "./current-user.service.client";
import { onPageShown } from "./page-shown.util";
import { rememberPerson, shopQueryClient } from "./query-client.service.client";
import { signedInEvent } from "./signed-in.util";
import { isSignedOutError } from "./signed-out-error.util";
import { onOtherTab, tellOtherTabs } from "./tabs.service";
import { visitorHint } from "./visitor-hint.util";
import { useVisitorQuery } from "./visitor-query.hook.client";

type ProductIds = readonly (number | string)[];

export type WishlistResult = "added" | "removed" | "signed-out";

const queryKey: QueryKey = apiQueries.wishlist.list.queryKey({ input: {} });
/** One list of ids for every heart and the list page. Nothing makes it old by time, only an event does. */
const wishlist = {
  queryFn: async (): Promise<ProductIds> => {
    // First, so a guest makes no list request.
    await fetchCurrentUser();

    return (await browserApi.wishlist.list({})).map(({ id }) => id);
  },
  queryKey,
  // A new heart tries a list that failed again, but not after the shop said that nobody is signed in.
  retryOnMount: ({ state }: { state: { error: unknown } }) => !isSignedOutError(state.error),
  staleTime: Infinity,
};
const asSet = (productIds: ProductIds) => new Set(productIds);
const listening = new WeakSet<QueryClient>();
/**
 * The clients whose page a sign-in reached in the background. A list that was off until then, such as a guest's, waits
 * until somebody looks. A member's list that was on is asked again at once, by `query-client.service.client.ts`.
 */
const unseen = new WeakSet<QueryClient>();
const drawers = new Set<() => void>();

function subscribe(draw: () => void) {
  drawers.add(draw);

  return () => void drawers.delete(draw);
}

function setUnseen(client: QueryClient, isUnseen: boolean) {
  if (unseen.has(client) === isUnseen) return;
  if (isUnseen) unseen.add(client);
  else unseen.delete(client);
  for (const draw of drawers) draw();
}

/** What makes the list old from outside this page. Once for each client, with the first part that reads the list. */
function listen() {
  const client = shopQueryClient();

  if (listening.has(client)) return;
  listening.add(client);
  onOtherTab("wishlist", () => {
    // A first list on its way is older than the news, and an invalidation alone would keep waiting for it.
    void client.cancelQueries({ queryKey }).then(() =>
      client.invalidateQueries({ queryKey, refetchType: document.visibilityState === "visible" ? "active" : "none" }));
  });
  window.addEventListener(signedInEvent, () => {
    if (document.visibilityState !== "visible") setUnseen(client, true);
  });
  // A page out of the back/forward cache gets the event of a sign-in or sign-out (`session-change.hook.client.ts`).
  onPageShown(() => {
    setUnseen(client, false);
    void client.refetchQueries({ queryKey, stale: true, type: "active" });
  });
}

function useList<Selected>(select: (productIds: ProductIds) => Selected): Selected | undefined {
  const isUnseen = useSyncExternalStore(subscribe, () => unseen.has(shopQueryClient()), () => false);

  return useVisitorQuery({ ...wishlist, enabled: !isUnseen, select }).data;
}

/**
 * Puts a product on the visitor's wishlist or takes it off, for every heart on the page and in the other tabs. Say what
 * the visitor wants, not «the other way round»: the page may not know the list yet. Asking twice is safe.
 */
export async function changeWishlist(productId: number | string, wished: boolean): Promise<WishlistResult> {
  // No request for a known guest: a 401 would tell the whole page that a session ended.
  if (!visitorHint(document.cookie).session) return "signed-out";
  const client = shopQueryClient();
  const isSamePerson = rememberPerson();
  const change = new MutationObserver(client, {
    mutationFn: () => {
      // It waited for the change before it, and somebody else may be there now: then it is not theirs to send.
      if (!isSamePerson()) throw new ORPCError("UNAUTHORIZED");

      return wished ? browserApi.wishlist.add({ productId }) : browserApi.wishlist.remove({ productId });
    },
    onError: () => {
      if (isSamePerson()) void client.invalidateQueries({ queryKey });
    },
    // A list on its way is older than this change.
    onMutate: () => client.cancelQueries({ queryKey }),
    onSuccess: async ({ productIds }) => {
      // A reading that started while this change was on its way is older than its answer.
      await client.cancelQueries({ queryKey });
      // Another person, or the same one after a new password or name: the answer is not written, the list is read again.
      if (isSamePerson()) client.setQueryData<ProductIds>(queryKey, productIds);
      else void client.invalidateQueries({ queryKey });
      tellOtherTabs("wishlist");
    },
    // One after the other: each answer is the whole list, so an older one must not come last.
    scope: { id: "wishlist" },
  });

  try {
    await change.mutate();
  } catch (error) {
    if (!isSignedOutError(error)) throw error;

    return "signed-out";
  }

  return wished ? "added" : "removed";
}

/** The products on the wishlist for the list page, or null until they are known. Reads the list again when the page opens. */
export function useWishedProducts(): null | ReadonlySet<number | string> {
  const productIds = useList(asSet);

  useEffect(() => {
    listen();
    void shopQueryClient().invalidateQueries({ queryKey });
  }, []);

  return productIds ?? null;
}

/** Whether a product is on the wishlist; false until the list is known and while the visitor is signed out. */
export function useWishlist(productId: number | string): boolean {
  const isWished = useList((productIds) => productIds.includes(productId));

  useEffect(listen, []);

  return isWished ?? false;
}
