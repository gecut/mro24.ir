"use client";

import type { ReactNode } from "react";

import { Toast } from "@heroui/react";
import { useRouter } from "next/navigation";
import { useCallback } from "react";
import { RouterProvider } from "react-aria-components";

import { AccountGateProvider } from "@/modules/auth/client";
import { CartProvider } from "@/modules/carts/features";
import { useSessionChange } from "@/shared/lib/client";
import { OverlayProvider, PersianLocaleProvider } from "@/shared/ui";

export type StorefrontProvidersProps = {
  children: ReactNode;
};

export function StorefrontProviders({ children }: StorefrontProvidersProps) {
  const router = useRouter();

  // The server tree belongs to the visitor: after a sign-out a protected route runs its server redirect.
  useSessionChange(useCallback(() => router.refresh(), [router]));

  // React Aria links (the search suggestions, menu items) navigate through the Next.js router
  // instead of reloading the document.
  return (
    <RouterProvider navigate={router.push} useHref={(href) => href}>
      <PersianLocaleProvider>
        <Toast.Provider maxVisibleToasts={3} placement="top" />
        <OverlayProvider>
          <AccountGateProvider>
            <CartProvider>{children}</CartProvider>
          </AccountGateProvider>
        </OverlayProvider>
      </PersianLocaleProvider>
    </RouterProvider>
  );
}
