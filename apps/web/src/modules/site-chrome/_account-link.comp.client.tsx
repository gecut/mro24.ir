"use client";

import type { ComponentProps } from "react";

import { preloadAuthModal } from "@/modules/auth/client";
import { IntentLink } from "@/shared/ui";

import { useSiteChromeAccountLink } from "./account-link.feature.client";

type AccountLinkProps = Omit<ComponentProps<typeof IntentLink>, "href" | "idle"> & {
  /** Why the dashboard needs an account; without it a guest only signs in. */
  reason?: string;
};

/** A link to the dashboard; a guest signs in first. A modified click (new tab) is left to the browser. */
export function AccountLink({ onClick, onPointerDown, reason, ...props }: AccountLinkProps) {
  const { follow, needsSignIn } = useSiteChromeAccountLink(reason);

  return (
    <IntentLink
      {...props}
      href="/profile"
      idle="nothing"
      onClick={(event) => {
        onClick?.(event);
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
        event.preventDefault();
        follow();
      }}
      onPointerDown={(event) => {
        onPointerDown?.(event);
        if (needsSignIn()) preloadAuthModal();
      }}
    />
  );
}
