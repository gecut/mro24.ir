"use client";

import type { ReactNode } from "react";

import { AccountGateContext } from "@/shared/lib/client";
import { LatePart, preloadPart } from "@/shared/ui";

import { useAccountGateRequest } from "./account-gate.feature.client";

// The modal holds the whole sign-in, so it comes after the page or with the first request.
const loadAuthModal = () => import("./_modal.comp.client").then((module) => module.AuthModal);

/** For what opens the sign-in modal, on pointer down. */
export const preloadAuthModal = () => preloadPart(loadAuthModal);

/**
 * Mounts the storefront's single account gate and serves `useAccountGate()` to everything below it. Mount it once, above
 * every caller; `StorefrontProviders` does.
 */
export function AccountGateProvider({ children }: { children: ReactNode }) {
  const { close, codesRef, isOpen, open, reason, signedIn } = useAccountGateRequest();

  return (
    <AccountGateContext.Provider value={open}>
      {children}
      <LatePart isOpen={isOpen} load={loadAuthModal} onUnavailable={close}>
        {(AuthModal) => <AuthModal codesRef={codesRef} isOpen={isOpen} onClose={close} onSignedIn={signedIn} reason={reason} />}
      </LatePart>
    </AccountGateContext.Provider>
  );
}
