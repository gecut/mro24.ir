import type { Metadata, Viewport } from "next";

import { isShopSuspended, SuspendedPage } from "@/modules/license/server";
import { BRAND_NAME, storeDescription, storeTitle } from "@/shared/lib";
import "@/styles/globals.css";
import { clientEnv, webEnv } from "@/shared/lib/server";

import { AnalyticsScript } from "./_analytics-script.comp.client";
import { shopFont } from "./_peyda-font.constants";

export const rootLayoutMetadata: Metadata = {
  description: storeDescription,
  icons: {
    apple: "/apple-touch-icon.png",
    icon: [
      { sizes: "any", url: "/favicon.ico" },
      { type: "image/svg+xml", url: "/icon.svg" },
    ],
  },
  metadataBase: new URL(webEnv.siteUrl),
  openGraph: {
    description: storeDescription,
    locale: "fa_IR",
    siteName: BRAND_NAME,
    title: storeTitle,
    type: "website",
  },
  title: {
    default: storeTitle,
    template: `%s | ${BRAND_NAME}`,
  },
  twitter: {
    card: "summary",
    description: storeDescription,
    title: storeTitle,
  },
};

export const rootLayoutViewport: Viewport = {
  colorScheme: "light",
  // As in the demo: a field that takes the focus never zooms the page on a phone.
  maximumScale: 1,
  // The white of the header.
  themeColor: "#ffffff",
  userScalable: false,
  viewportFit: "cover",
};

export async function RootLayout({ children }: { children: React.ReactNode }) {
  // A cached read, so a page stays stored; the license clears them all when this changes.
  const isSuspended = await isShopSuspended();

  return (
    <html
      className={`${shopFont.variable} light overflow-x-clip`}
      // The page scrolls smoothly to an anchor; Next.js needs the mark to jump to the top on a navigation.
      data-scroll-behavior="smooth"
      data-theme="light"
      dir="rtl"
      lang="fa-IR"
    >
      <body className="bg-background text-foreground min-h-svh overflow-x-clip font-sans">
        {isSuspended ? <SuspendedPage /> : children}
        <AnalyticsScript settings={clientEnv.analytics} />
      </body>
    </html>
  );
}
