"use client";

import type { ReactNode } from "react";

import { PathnameBoundary } from "@/shared/ui";

import { isPurchasePage } from "./_is-current-page.util";

/** The footer stands under every page but the cart and the checkout. */
export function FooterFrame({ children }: { children: ReactNode }) {
  return <PathnameBoundary>{(pathname) => (isPurchasePage(pathname) ? null : children)}</PathnameBoundary>;
}
