import type { Metadata, Viewport } from "next";

import { shopFont } from "@shop-font";
import { match } from "ts-pattern";

import { latencyMsFor, readLicenseState, SuspendedPage } from "@/modules/license/server";
import { BRAND_NAME, storeDescription, storeTitle } from "@/shared/lib";
import "@/styles/globals.css";
import { clientEnv, webEnv } from "@/shared/lib/server";

import { AnalyticsScript } from "./_analytics-script.comp.client";
import { PAGE_THEME_COLOR } from "./_theme-color.constants";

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
  // The white of the header for the first paint; it turns green while the announcement covers the top (useBrowserThemeColor).
  themeColor: PAGE_THEME_COLOR,
  viewportFit: "cover",
};

export async function RootLayout({ children }: { children: React.ReactNode }) {
  // The remote license verdict, read once off the per-visitor path: readLicenseState keeps no clock, so a cached render
  // stays static. The latency is applied at render time only (a positive verdict), and a suspended shop shows the notice
  // in place of the whole site. With enforcement off the state is always normal, so this is a no-op.
  const licenseState = readLicenseState();
  const licenseLatencyMs = latencyMsFor(licenseState);

  if (licenseLatencyMs > 0) await new Promise((resolve) => setTimeout(resolve, licenseLatencyMs));

  const content = match(licenseState)
    .with({ kind: "suspend" }, () => <SuspendedPage />)
    .with({ kind: "delay" }, { kind: "normal" }, () => children)
    .exhaustive();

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
        {content}
        <AnalyticsScript settings={clientEnv.analytics} />
      </body>
    </html>
  );
}
