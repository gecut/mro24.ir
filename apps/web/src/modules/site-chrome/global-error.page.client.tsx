"use client";

import "@/styles/globals.css";
import { RouteError, type RouteErrorProps } from "@/shared/ui";

import { shopFont } from "./_peyda-font.constants";

// Replaces the root layout, so it renders its own document and uses no provider.
export function GlobalErrorPage({ error, retry }: RouteErrorProps) {
  return (
    <html className={`${shopFont.variable} light`} data-theme="light" dir="rtl" lang="fa-IR">
      <body className="min-h-svh bg-background font-sans text-foreground">
        <RouteError error={error} retry={retry} />
      </body>
    </html>
  );
}
