"use client";

import { createContext, useCallback, useContext } from "react";

import { loginRedirect } from "./login-redirect.util";

export type AccountGateRequest = {
  /** The page that opens after the sign-in, such as `/profile`. Without it the visitor stays where they are. */
  goTo?: string;
  /** Runs once the visitor signed in inside the gate; never after a dismissal. It wins over `goTo`. */
  onSignedIn?: () => void;
  /** The whole sentence that the visitor reads: why this needs an account. */
  reason?: string;
};

export type OpenAccountGate = (request?: AccountGateRequest) => void;

/** Filled by `AccountGateProvider` (modules/auth); null outside the storefront chrome. */
export const AccountGateContext = createContext<null | OpenAccountGate>(null);

/**
 * Opens the account gate: the sign-in in a modal, over the page that the visitor is on.
 *
 * Call the returned function when an action meets a guest: on a `signed-out` / `UNAUTHORIZED` answer, or before the action
 * when the page already knows the visitor is a guest. Make `onSignedIn` safe to repeat: the member's data may already hold
 * the result, so add, never toggle. Without `AccountGateProvider` (modules/auth) above the caller it leads to the sign-in page.
 *
 * @example
 * openAccountGate({ goTo: "/profile", reason: "برای مشاهده داشبورد کاربری، ابتدا وارد حساب خود شوید." });
 * openAccountGate({ onSignedIn: () => void wish(), reason: "برای افزودن محصول به فهرست علاقه‌مندی‌ها، لطفاً وارد حساب کاربری خود شوید." });
 */
export function useAccountGate(): OpenAccountGate {
  const open = useContext(AccountGateContext);

  return useCallback<OpenAccountGate>(
    (request = {}) => {
      if (open) {
        open(request);

        return;
      }
      window.location.assign(loginRedirect(request.goTo ?? `${window.location.pathname}${window.location.search}`));
    },
    [open],
  );
}
