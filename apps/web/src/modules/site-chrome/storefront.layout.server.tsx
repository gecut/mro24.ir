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
      {/*
        With the header, never shorter than the large viewport, so the footer starts below the first screen. Not svh: Safari
        shows the page below its own bar. Not dvh: the footer would move during a scroll. The header is 148px on a phone
        (rows of 72px and 76px) and 70px from md. The top margin of the footer is the reserve.
      */}
      <main className="min-h-[calc(100lvh-148px)] w-full pb-4 pt-2 md:min-h-[calc(100lvh-70px)]" id="main-content" tabIndex={-1}>
        {children}
      </main>
      <Suspense fallback={<FooterFallback />}>
        <Footer />
      </Suspense>
      <DeferredQuickView />
    </StorefrontProviders>
  );
}
