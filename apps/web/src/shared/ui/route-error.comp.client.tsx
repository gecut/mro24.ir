"use client";

import { useEffect, useRef } from "react";

import { logBrowserError } from "@/shared/lib/client";

export type RouteErrorProps = {
  error: Error & { digest?: string };
  retry(): void;
  title?: string;
};

/** Route-level error state; logs once per mounted error and retries the failed segment. */
export function RouteError({
  error,
  retry,
  title = "مشکلی پیش آمد",
}: RouteErrorProps) {
  const loggedError = useRef<Error | null>(null);

  useEffect(() => {
    if (loggedError.current === error) return;
    loggedError.current = error;
    logBrowserError(
      {
        component: "route-error",
        digest: error.digest,
        event: "web.route.failed",
      },
      error,
      "Route rendering failed",
    );
  }, [error]);

  return (
    <div className="mx-auto grid min-h-[70svh] max-w-7xl place-items-center px-4 pb-8 sm:px-6">
      <section className="w-full max-w-xl space-y-4 rounded-3xl bg-default/60 p-6 text-center">
        <h1 className="text-lg font-black text-foreground">{title}</h1>
        <p className="text-xs leading-relaxed text-muted">
          صفحه بارگذاری نشد. دوباره تلاش کنید.
        </p>
        <button
          className="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-lg bg-primary px-5 py-2.5 text-xs font-bold text-primary-foreground transition-colors hover:bg-primary-hover sm:text-sm"
          onClick={retry}
          type="button"
        >
          تلاش دوباره
        </button>
      </section>
    </div>
  );
}
