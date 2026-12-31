import type { Metadata, Viewport } from "next";

import { shopIdentity } from "@repo/contracts/shop-identity";
import localFont from "next/font/local";

import { BRAND_NAME, storeDescription, storeTitle } from "@/shared/lib";
import "@/styles/globals.css";
import { clientEnv, webEnv } from "@/shared/lib/server";

import { AnalyticsScript } from "./_analytics-script.comp.client";

// Only the weights of the type steps in globals.css. Each file is preloaded, so a new weight slows the first paint.
const peyda = localFont({
  display: "swap",
  src: [
    { path: "../../styles/fonts/peyda-regular.woff2", style: "normal", weight: "400" },
    { path: "../../styles/fonts/peyda-semibold.woff2", style: "normal", weight: "600" },
    { path: "../../styles/fonts/peyda-bold.woff2", style: "normal", weight: "700" },
    { path: "../../styles/fonts/peyda-extrabold.woff2", style: "normal", weight: "800" },
  ],
  variable: "--font-peyda",
});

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
  // The brand colour (--brand) for the first paint, when the top banner or the
  // home hero holds the top; the header then keeps it in step with the screen (useBrowserThemeColor).
  themeColor: shopIdentity.colors.brand,
  viewportFit: "cover",
};

export function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      className={`${peyda.variable} light overflow-x-clip`}
      // The page scrolls smoothly to an anchor; Next.js needs the mark to jump to the top on a navigation.
      data-scroll-behavior="smooth"
      data-theme="light"
      dir="rtl"
      lang="fa-IR"
    >
      <body className="bg-background text-foreground min-h-svh overflow-x-clip font-sans">
        {children}
        <AnalyticsScript settings={clientEnv.analytics} />
      </body>
    </html>
  );
}
