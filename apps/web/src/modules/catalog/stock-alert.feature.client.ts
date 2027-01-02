"use client";

import { ORPCError } from "@orpc/client";
import { MutationObserver, type QueryClient, type QueryKey } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import { match, P } from "ts-pattern";

import type { Tell, ToastMessage } from "@/shared/lib";

import { signedOutEvent } from "@/shared/lib";
import {
  apiQueries,
  browserApi,
  fetchCurrentUser,
  isSignedOutError,
  readableApiError,
  rememberPerson,
  shopQueryClient,
  useAccountGate,
  useVisitorQuery,
  visitorHint,
} from "@/shared/lib/client";

import type { PurchaseVariant } from "./_purchase-state.util";
import type { StockAlerts, StockAlertView } from "./_stock-alert.util";

import { stockAlertRefusal, type StockAlertRefusal, stockAlertRefusalText, stockAlertView } from "./_stock-alert.util";

type StockAlertResult = "saved" | "signed-out" | StockAlertRefusal;
/** What the cache holds: «loading» and «failed» are states of the query, not answers. */
type StockAlertAnswer = Exclude<StockAlerts, { kind: "failed" | "loading" }>;

const queryKey: QueryKey = apiQueries.stockAlerts.list.queryKey({ input: {} });
const ready = (variantIds: readonly PurchaseVariant["id"][]): StockAlertAnswer => ({ kind: "ready", variantIds: new Set(variantIds) });
/** One list for every bell of the page. Nothing makes it old by time, only an event does. */
const stockAlerts = {
  // Kept while no bell is on the page, so «not offered» stays until the session changes.
  gcTime: Infinity,
  queryFn: async (): Promise<StockAlertAnswer> => {
    try {
      // First, so a guest makes no list request.
      await fetchCurrentUser();

      return ready((await browserApi.stockAlerts.list({})).variantIds);
    } catch (error) {
      if (isSignedOutError(error)) return { kind: "guest" };
      throw error;
    }
  },
  queryKey,
  staleTime: Infinity,
};
const listening = new WeakSet<QueryClient>();

/** Once for each client, with the first bell: a session that ended leaves a guest, who is asked to sign in at a press. */
function listen() {
  const client = shopQueryClient();

  if (listening.has(client)) return;
  listening.add(client);
  // It runs after the client dropped the answers of the person before.
  window.addEventListener(signedOutEvent, () => client.setQueryData<StockAlertAnswer>(queryKey, { kind: "guest" }));
}

/** Asks for the message about a variant, or takes the request back. */
async function changeStockAlert(variantId: PurchaseVariant["id"], wanted: boolean): Promise<StockAlertResult> {
  const client = shopQueryClient();

  // No request for a known guest: a 401 would tell the whole page that a session ended.
  if (!visitorHint(document.cookie).session || client.getQueryData<StockAlertAnswer>(queryKey)?.kind === "guest") return "signed-out";
  const isSamePerson = rememberPerson();
  /** A list on its way is older than what is written here. Nothing is written for somebody else. */
  const show = async (answer: StockAlertAnswer) => {
    await client.cancelQueries({ queryKey });
    // Another person, or the same one after a new password or name: the list is read again.
    if (isSamePerson()) client.setQueryData<StockAlertAnswer>(queryKey, answer);
    else void client.invalidateQueries({ queryKey });
  };
  const change = new MutationObserver(client, {
    mutationFn: () => {
      // It waited for the change before it, and somebody else may be there now: then it is not theirs to send.
      if (!isSamePerson()) throw new ORPCError("UNAUTHORIZED");

      return wanted ? browserApi.stockAlerts.create({ variantId }) : browserApi.stockAlerts.remove({ variantId });
    },
    onError: async (error) => {
      if (!isSamePerson()) return;
      if (stockAlertRefusal(error) === "not-offered") await show({ kind: "not-offered" });
      // The answer may be lost after the shop saved it, so the list decides what is true.
      else void client.invalidateQueries({ queryKey });
    },
    onMutate: () => client.cancelQueries({ queryKey }),
    onSuccess: ({ variantIds }) => show(ready(variantIds)),
    // One after the other: each answer is the whole list, so an older one must not come last.
    scope: { id: "stock-alerts" },
  });

  try {
    await change.mutate();
  } catch (error) {
    if (isSignedOutError(error)) return "signed-out";
    const refusal = stockAlertRefusal(error);

    if (refusal === null) throw error;

    return refusal;
  }

  return "saved";
}

/**
 * The back-in-stock request of one variant, shared by the page: one press asks for it, the next one cancels it. A guest
 * signs in first. Asking twice is safe: the shop keeps one request.
 */
export function useStockAlert(variantId: PurchaseVariant["id"], { tell }: { tell: Tell }) {
  const { data, isError, refetch } = useVisitorQuery({ ...stockAlerts, select: (answer) => stockAlertView(answer, variantId) });
  const isChanging = useRef(false);
  const openAccountGate = useAccountGate();
  const view: StockAlertView = data ?? (isError ? "failed" : "checking");

  useEffect(listen, []);

  async function run(wanted: boolean, success: ToastMessage) {
    if (isChanging.current) return;
    isChanging.current = true;
    try {
      match(await changeStockAlert(variantId, wanted))
        .with("saved", () => tell(success))
        // Safe to repeat after the sign-in: asking keeps one request, cancelling a missing one is no error.
        .with("signed-out", () => {
          tell({ description: "برای اطلاع‌رسانی موجودی کالا ابتدا وارد شوید.", title: "ورود به حساب کاربری لازم است", tone: "info" });
          openAccountGate({
            onSignedIn: () => void run(wanted, success),
            reason: "برای فعال‌سازی اطلاع‌رسانی موجودی کالا، لطفاً وارد حساب کاربری خود شوید.",
          });
        })
        .with(P.union("in-stock", "not-offered", "too-many"), (refusal) => tell({ title: stockAlertRefusalText(refusal), tone: "warning" }))
        .exhaustive();
    } catch (error) {
      tell({ title: readableApiError(error), tone: "danger" });
    } finally {
      isChanging.current = false;
    }
  }

  /** Asks, cancels, or reads the requests again when that failed. */
  function press() {
    // The query keeps quiet about a known guest, who can ask: the press leads to the sign-in.
    match(visitorHint(document.cookie).session ? view : "idle")
      .with("checking", () => undefined)
      .with("not-offered", () => tell({ title: stockAlertRefusalText("not-offered"), tone: "warning" }))
      .with("failed", () => void refetch())
      .with("idle", () => void run(true, {
        description: "به‌محض موجود شدن کالا به شما اطلاع می‌دهیم.",
        title: "اطلاع‌رسانی موجودی فعال شد",
        tone: "success",
      }))
      .with("waiting", () => void run(false, { title: "اطلاع‌رسانی موجودی غیرفعال شد", tone: "info" }))
      .exhaustive();
  }

  return {
    /** The visitor waits for a message about this variant. */
    isOn: view === "waiting",
    press,
  };
}
