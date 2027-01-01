import Link from "next/link";
import { Suspense } from "react";

import { DeferredQuickView } from "@/modules/catalog";
import { webEnv } from "@/shared/lib/server";

import { BottomNavigation } from "./_bottom-navigation.comp.client";
import { Footer, FooterFallback } from "./footer.comp.server";
import { Header } from "./header.comp.client";
import { StorefrontProviders } from "./storefront.provider.client";

export function StorefrontLayout({ children }: { children: React.ReactNode }) {
  return (
    <StorefrontProviders>
      {/* Seen only while it has the focus of the keyboard. */}
      <Link
        className="fixed start-4 top-3 z-[70] -translate-y-24 rounded-lg bg-primary px-4 py-2 text-xs font-bold text-primary-foreground focus:translate-y-0"
        href="#main-content"
      >
        رفتن به محتوای اصلی
      </Link>
      <Header mapKey={webEnv.neshanWebKey} />
      <BottomNavigation />
      <main className="w-full pb-4 pt-2" id="main-content" tabIndex={-1}>
        {children}
      </main>
      <Suspense fallback={<FooterFallback />}>
        <Footer />
      </Suspense>
      <DeferredQuickView />
    </StorefrontProviders>
  );
}
