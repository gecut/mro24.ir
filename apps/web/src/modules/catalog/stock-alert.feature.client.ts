"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { match, P } from "ts-pattern";

import type { Tell, ToastMessage } from "@/shared/lib";

import { signedInEvent, signedOutEvent } from "@/shared/lib";
import { browserApi, fetchCurrentUser, readableApiError, useAccountGate } from "@/shared/lib/client";

import type { PurchaseVariant } from "./_purchase-state.util";
import type { StockAlertResult } from "./_stock-alert-store.service";
import type { StockAlerts } from "./_stock-alert.util";

import { createStockAlertStore } from "./_stock-alert-store.service";
import { stockAlertRefusalText, stockAlertView } from "./_stock-alert.util";

const store = createStockAlertStore({
  create: (input) => browserApi.stockAlerts.create(input),
  currentUser: fetchCurrentUser,
  list: () => browserApi.stockAlerts.list({}),
  remove: (input) => browserApi.stockAlerts.remove(input),
});

const serverSnapshot: StockAlerts = { kind: "loading" };

if (typeof window !== "undefined") {
  window.addEventListener(signedOutEvent, store.signedOut);
  window.addEventListener(signedInEvent, store.signedIn);
}

/**
 * The back-in-stock request of one variant, shared by the page: one press asks for it, the next one cancels it. A guest
 * signs in first. Asking twice is safe: the shop keeps one request.
 */
export function useStockAlert(variantId: PurchaseVariant["id"], { tell }: { tell: Tell }) {
  const alerts = useSyncExternalStore(store.subscribe, store.snapshot, () => serverSnapshot);
  const isChanging = useRef(false);
  const openAccountGate = useAccountGate();
  const view = stockAlertView(alerts, variantId);

  useEffect(() => store.ensureLoaded(), []);

  async function run(change: () => Promise<StockAlertResult>, success: ToastMessage) {
    if (isChanging.current) return;
    isChanging.current = true;
    try {
      match(await change())
        .with("saved", () => tell(success))
        // Safe to repeat after the sign-in: asking keeps one request, cancelling a missing one is no error.
        .with("signed-out", () => {
          tell({ description: "برای اطلاع‌رسانی موجودی کالا ابتدا وارد شوید.", title: "ورود به حساب کاربری لازم است", tone: "info" });
          openAccountGate({
            onSignedIn: () => void run(change, success),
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
    match(view)
      .with("checking", () => undefined)
      .with("not-offered", () => tell({ title: stockAlertRefusalText("not-offered"), tone: "warning" }))
      .with("failed", () => void store.reload())
      .with("idle", () => void run(() => store.request(variantId), {
        description: "به‌محض موجود شدن کالا به شما اطلاع می‌دهیم.",
        title: "اطلاع‌رسانی موجودی فعال شد",
        tone: "success",
      }))
      .with("waiting", () => void run(() => store.cancel(variantId), { title: "اطلاع‌رسانی موجودی غیرفعال شد", tone: "info" }))
      .exhaustive();
  }

  return {
    /** The visitor waits for a message about this variant. */
    isOn: view === "waiting",
    press,
  };
}
