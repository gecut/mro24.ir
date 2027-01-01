"use client";

import { BRAND_NAME } from "@/shared/lib";
import { BottomSheet } from "@/shared/ui";

import type { AuthFlowOptions } from "./auth-flow.feature.client";

import { AuthFlowView } from "./_flow.comp.client";

export type AuthModalProps = Pick<AuthFlowOptions, "codesRef" | "onSignedIn"> & {
  isOpen: boolean;
  onClose: () => void;
  reason?: string;
};

/** The sign-in over the page that the visitor is on. */
export function AuthModal({ codesRef, isOpen, onClose, onSignedIn, reason }: AuthModalProps) {
  return (
    <BottomSheet
      closeAriaLabel="بستن پنجره ورود"
      fullHeight
      hideHeaderTitle
      isOpen={isOpen}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      size="sm"
      title={`حساب کاربری ${BRAND_NAME}`}
    >
      {isOpen ? <AuthFlowView codesRef={codesRef} mode="modal" onSignedIn={onSignedIn} reason={reason} /> : null}
    </BottomSheet>
  );
}
