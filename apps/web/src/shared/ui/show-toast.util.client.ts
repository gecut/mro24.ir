"use client";

import type { ToastMessage } from "@/shared/lib";

import { logBrowserError } from "@/shared/lib/client";

/**
 * Shows a short message at the top of the screen, in the `Toast.Provider` of the layout. A feature never calls it: it takes a
 * `tell` option, and the look gives this function.
 */
export function showToast(message: ToastMessage): void {
  import("./_toast-queue.util.client").then(
    ({ queueToast }) => queueToast(message),
    (error: unknown) => logBrowserError({ component: "toast", event: "web.toast.load_failed" }, error, "A message was not shown"),
  );
}
